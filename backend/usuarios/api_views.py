"""Vistas de la API de autenticación y perfil de usuario."""

from django.db.models import Count, Q
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import generics
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from academico.models import Inscripcion, Materia, PeriodoAcademico, Seccion
from anuncios.models import Anuncio, Categoria

from .models import Usuario
from .permissions import EsAdministrador, EsGestion
from .serializers import (
    EstadisticasSerializer,
    RegistroSerializer,
    TokenObtainPairRequestSerializer,
    TokenObtainPairResponseSerializer,
    TokenRefreshRequestSerializer,
    TokenRefreshResponseSerializer,
    UsuarioSerializer,
)


class TokenObtainPairSerializerES(TokenObtainPairSerializer):
    """Serializer JWT que devuelve los errores de acceso en español."""

    default_error_messages = {
        "no_active_account": "No existe una cuenta activa con esas credenciales.",
    }


class TokenObtainPairViewES(TokenObtainPairView):
    """Inicio de sesión por JWT con mensajes de error en español."""

    serializer_class = TokenObtainPairSerializerES

    @extend_schema(
        request=TokenObtainPairRequestSerializer,
        responses={200: TokenObtainPairResponseSerializer},
        summary="Iniciar sesión y obtener tokens JWT",
        description=(
            "Valida las credenciales y devuelve un token de acceso y otro de "
            "refresco para consumir la API."
        ),
        tags=["Autenticación"],
    )
    def post(self, request, *args, **kwargs):
        """Documenta y delega el inicio de sesión en SimpleJWT."""
        return super().post(request, *args, **kwargs)


class TokenRefreshViewES(TokenRefreshView):
    """Renueva el token de acceso con el token de refresco."""

    @extend_schema(
        request=TokenRefreshRequestSerializer,
        responses={200: TokenRefreshResponseSerializer},
        summary="Renovar el token de acceso",
        description=(
            "Recibe el token de refresco y devuelve un nuevo token de acceso "
            "sin solicitar nuevamente las credenciales."
        ),
        tags=["Autenticación"],
    )
    def post(self, request, *args, **kwargs):
        """Documenta y delega el refresco en SimpleJWT."""
        return super().post(request, *args, **kwargs)


class RegistroAPIView(generics.CreateAPIView):
    """Registro público de estudiantes consumido por el frontend Vite."""

    queryset = Usuario.objects.all()
    serializer_class = RegistroSerializer
    # El registro debe poder usarse sin token.
    permission_classes = [AllowAny]

    @extend_schema(tags=["Autenticación"])
    def post(self, request, *args, **kwargs):
        """Documenta y delega el registro de estudiantes."""
        return super().post(request, *args, **kwargs)


class MeAPIView(generics.RetrieveAPIView):
    """Devuelve los datos y el rol del usuario autenticado."""

    serializer_class = UsuarioSerializer
    permission_classes = [IsAuthenticated]

    @extend_schema(tags=["Autenticación"])
    def get(self, request, *args, **kwargs):
        """Documenta y delega la consulta del perfil autenticado."""
        return super().get(request, *args, **kwargs)

    def get_object(self):
        """El recurso solicitado es siempre el usuario del token."""
        return self.request.user


class UsuarioListAPIView(generics.ListAPIView):
    """Lista usuarios activos para los selectores del panel de gestión.

    Admite el filtro ``?rol=DOC`` o ``?rol=EST`` para limitar el resultado al
    rol que necesita el formulario del frontend.
    """

    serializer_class = UsuarioSerializer
    permission_classes = [EsGestion]

    @extend_schema(
        parameters=[
            OpenApiParameter(
                name="rol",
                type=str,
                location=OpenApiParameter.QUERY,
                required=False,
                enum=[choice[0] for choice in Usuario.Rol.choices],
                description=(
                    "Filtra los usuarios activos por rol, por ejemplo DOC o EST."
                ),
            ),
        ],
        tags=["Autenticación"],
    )
    def get(self, request, *args, **kwargs):
        """Documenta y delega el listado de usuarios activos."""
        return super().get(request, *args, **kwargs)

    def get_queryset(self):
        """Ordena los usuarios y aplica el filtro opcional por rol."""
        queryset = Usuario.objects.filter(is_active=True).order_by(
            "first_name",
            "last_name",
            "username",
        )
        rol = self.request.query_params.get("rol")
        if rol in dict(Usuario.Rol.choices):
            queryset = queryset.filter(rol=rol)
        return queryset


class EstadisticasAPIView(APIView):
    """Entrega métricas globales solo al rol administrador."""

    permission_classes = [EsAdministrador]

    @extend_schema(
        responses={200: EstadisticasSerializer},
        summary="Obtener estadísticas globales",
        description=(
            "Devuelve métricas de usuarios, estructura académica y anuncios. "
            "El endpoint está reservado al rol administrador."
        ),
        tags=["Estadísticas"],
    )
    def get(self, request):
        """Calcula los totales de usuarios, estructura académica y anuncios."""
        usuarios = Usuario.objects.aggregate(
            total=Count("id"),
            activos=Count("id", filter=Q(is_active=True)),
            inactivos=Count("id", filter=Q(is_active=False)),
            estudiantes_activos=Count(
                "id",
                filter=Q(is_active=True, rol=Usuario.Rol.ESTUDIANTE),
            ),
            docentes_activos=Count(
                "id",
                filter=Q(is_active=True, rol=Usuario.Rol.DOCENTE),
            ),
            coordinadores_activos=Count(
                "id",
                filter=Q(is_active=True, rol=Usuario.Rol.COORDINADOR),
            ),
            administradores_activos=Count(
                "id",
                filter=Q(is_active=True, rol=Usuario.Rol.ADMINISTRADOR),
            ),
        )
        periodo_activo = (
            PeriodoAcademico.objects.filter(activo=True)
            .values_list("nombre", flat=True)
            .first()
        )
        academico = {
            "periodos": PeriodoAcademico.objects.count(),
            "periodos_activos": PeriodoAcademico.objects.filter(activo=True).count(),
            "periodo_activo": periodo_activo,
            "materias": Materia.objects.count(),
            "secciones": Seccion.objects.count(),
            "inscripciones": Inscripcion.objects.count(),
            "secciones_sin_docente": Seccion.objects.filter(
                docente__isnull=True
            ).count(),
            "estudiantes_sin_inscripcion": Usuario.objects.filter(
                is_active=True,
                rol=Usuario.Rol.ESTUDIANTE,
                inscripciones__isnull=True,
            ).count(),
        }
        anuncios = Anuncio.objects.aggregate(
            total=Count("id"),
            publicados=Count("id", filter=Q(publicado=True)),
            borradores=Count("id", filter=Q(publicado=False)),
            generales=Count("id", filter=Q(seccion__isnull=True)),
            por_seccion=Count("id", filter=Q(seccion__isnull=False)),
        )
        anuncios["categorias"] = Categoria.objects.count()
        return Response(
            {
                "usuarios": usuarios,
                "academico": academico,
                "anuncios": anuncios,
            }
        )
