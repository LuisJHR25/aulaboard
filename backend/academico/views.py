"""Vistas de la API de estructura académica."""

from drf_spectacular.utils import OpenApiParameter, extend_schema, extend_schema_view
from rest_framework.permissions import IsAuthenticated
from rest_framework.viewsets import ModelViewSet

from usuarios.models import Usuario
from usuarios.permissions import LecturaAutenticadaEscrituraGestion

from .models import Inscripcion, Materia, PeriodoAcademico, Seccion
from .permissions import InscripcionPermission
from .serializers import (
    InscripcionSerializer,
    MateriaSerializer,
    PeriodoAcademicoSerializer,
    SeccionSerializer,
)


class PeriodoAcademicoViewSet(ModelViewSet):
    """CRUD de períodos académicos.

    Cualquier usuario autenticado puede leer; solo la gestión puede escribir.
    """

    queryset = PeriodoAcademico.objects.all()
    serializer_class = PeriodoAcademicoSerializer
    permission_classes = [LecturaAutenticadaEscrituraGestion]


class MateriaViewSet(ModelViewSet):
    """CRUD de materias con lectura abierta y escritura de gestión."""

    queryset = Materia.objects.all()
    serializer_class = MateriaSerializer
    permission_classes = [LecturaAutenticadaEscrituraGestion]


@extend_schema_view(
    list=extend_schema(
        parameters=[
            OpenApiParameter(
                name="periodo",
                type=int,
                location=OpenApiParameter.QUERY,
                required=False,
                description="Filtra las secciones por ID del período académico.",
            ),
            OpenApiParameter(
                name="materia",
                type=int,
                location=OpenApiParameter.QUERY,
                required=False,
                description="Filtra las secciones por ID de la materia.",
            ),
        ],
    ),
)
class SeccionViewSet(ModelViewSet):
    """CRUD de secciones.

    Admite filtros opcionales por período y materia mediante la URL, por
    ejemplo ``/api/academico/secciones/?periodo=1``.
    """

    serializer_class = SeccionSerializer
    permission_classes = [LecturaAutenticadaEscrituraGestion]

    def get_queryset(self):
        """Devuelve las secciones y aplica los filtros de la URL."""
        queryset = Seccion.objects.select_related("materia", "periodo", "docente")
        periodo = self.request.query_params.get("periodo")
        materia = self.request.query_params.get("materia")
        if periodo:
            queryset = queryset.filter(periodo_id=periodo)
        if materia:
            queryset = queryset.filter(materia_id=materia)
        return queryset


class InscripcionViewSet(ModelViewSet):
    """CRUD de inscripciones de estudiantes a secciones.

    El estudiante se inscribe a sí mismo; la gestión administra todas las
    inscripciones y los docentes solo pueden consultar las de sus secciones.
    """

    queryset = Inscripcion.objects.all()
    serializer_class = InscripcionSerializer
    permission_classes = [IsAuthenticated, InscripcionPermission]

    def get_queryset(self):
        """Filtra las inscripciones visibles según el rol del usuario."""
        usuario = self.request.user
        queryset = Inscripcion.objects.select_related(
            "estudiante",
            "seccion",
            "seccion__materia",
            "seccion__periodo",
        )
        # La gestión ve todas las inscripciones del sistema.
        if usuario.is_superuser or usuario.rol in (
            Usuario.Rol.ADMINISTRADOR,
            Usuario.Rol.COORDINADOR,
        ):
            return queryset
        # El docente ve las inscripciones de las secciones que dicta.
        if usuario.rol == Usuario.Rol.DOCENTE:
            return queryset.filter(seccion__docente=usuario)
        # El estudiante solo ve sus propias inscripciones.
        return queryset.filter(estudiante=usuario)

    def perform_create(self, serializer):
        """Inscribe al estudiante autenticado; la gestión elige el estudiante."""
        usuario = self.request.user
        if usuario.rol == Usuario.Rol.ESTUDIANTE:
            serializer.save(estudiante=usuario)
        else:
            serializer.save()
