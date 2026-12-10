"""Vistas de la API de anuncios."""

from django.db.models import Q
from rest_framework.permissions import IsAuthenticated
from rest_framework.viewsets import ModelViewSet

from usuarios.models import Usuario
from usuarios.permissions import LecturaAutenticadaEscrituraGestion

from .models import Anuncio, Categoria
from .permissions import PuedePublicarAnuncio
from .serializers import AnuncioSerializer, CategoriaSerializer


class CategoriaViewSet(ModelViewSet):
    """CRUD de categorías: lectura abierta y escritura de gestión."""

    queryset = Categoria.objects.all()
    serializer_class = CategoriaSerializer
    permission_classes = [LecturaAutenticadaEscrituraGestion]


class AnuncioViewSet(ModelViewSet):
    """CRUD de anuncios con visibilidad filtrada por rol.

    - Estudiante: anuncios generales y de las secciones donde está inscrito.
    - Docente: anuncios generales y de las secciones que dicta.
    - Coordinación y administración: todos los anuncios.
    """

    queryset = Anuncio.objects.all()
    serializer_class = AnuncioSerializer
    permission_classes = [IsAuthenticated, PuedePublicarAnuncio]

    def get_queryset(self):
        """Filtra los anuncios visibles según el rol del usuario.

        El filtro se aplica también al detalle, de modo que un estudiante no
        puede consultar por ID un anuncio de una sección ajena (recibe 404).
        """
        usuario = self.request.user
        queryset = Anuncio.objects.select_related(
            "categoria",
            "autor",
            "seccion",
            "seccion__materia",
        )

        # La gestión ve todo, incluidos los anuncios no publicados.
        if usuario.is_superuser or usuario.rol in (
            Usuario.Rol.ADMINISTRADOR,
            Usuario.Rol.COORDINADOR,
        ):
            return queryset

        # El docente ve los generales y los de sus secciones. También ve sus
        # propios borradores, aunque no estén publicados.
        if usuario.rol == Usuario.Rol.DOCENTE:
            visibles = Q(seccion__isnull=True) | Q(seccion__docente=usuario)
            return queryset.filter(visibles).filter(
                Q(publicado=True) | Q(autor=usuario)
            )

        # El estudiante ve los generales y los de sus secciones inscritas.
        visibles = Q(seccion__isnull=True) | Q(
            seccion__inscripciones__estudiante=usuario
        )
        return queryset.filter(visibles, publicado=True).distinct()

    def perform_create(self, serializer):
        """Registra como autor al usuario autenticado."""
        serializer.save(autor=self.request.user)
