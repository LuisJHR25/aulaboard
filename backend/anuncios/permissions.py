"""Permisos para la publicación y edición de anuncios."""

from rest_framework.permissions import SAFE_METHODS, BasePermission

from usuarios.models import Usuario


class PuedePublicarAnuncio(BasePermission):
    """Permite publicar solo a docentes y a la gestión académica.

    Además, un docente solo puede editar o eliminar los anuncios que él
    mismo escribió; la administración y la coordinación pueden editar todos.
    """

    message = "No tienes permiso para publicar o modificar este anuncio."

    def has_permission(self, request, view):
        """Controla el acceso general al recurso de anuncios."""
        usuario = request.user
        if not (usuario and usuario.is_authenticated):
            return False
        # Todos los usuarios autenticados pueden consultar anuncios.
        if request.method in SAFE_METHODS:
            return True
        # Publicar o modificar requiere un rol autorizado.
        return usuario.is_superuser or usuario.rol in (
            Usuario.Rol.ADMINISTRADOR,
            Usuario.Rol.COORDINADOR,
            Usuario.Rol.DOCENTE,
        )

    def has_object_permission(self, request, view, obj):
        """El autor puede editar su anuncio; la gestión puede editar todos."""
        if request.method in SAFE_METHODS:
            return True
        usuario = request.user
        if usuario.is_superuser or usuario.rol in (
            Usuario.Rol.ADMINISTRADOR,
            Usuario.Rol.COORDINADOR,
        ):
            return True
        return obj.autor_id == usuario.id
