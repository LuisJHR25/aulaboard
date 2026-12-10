"""Permisos específicos de las inscripciones."""

from rest_framework.permissions import SAFE_METHODS, BasePermission

from usuarios.models import Usuario


class InscripcionPermission(BasePermission):
    """Controla el acceso a las inscripciones según el rol.

    La gestión puede administrar todas; cada estudiante solo las suyas y los
    docentes pueden consultar las de las secciones que dictan.
    """

    message = "No tienes permiso sobre esta inscripción."

    def has_permission(self, request, view):
        """Exige autenticación y limita quién puede escribir inscripciones."""
        usuario = request.user
        if not (usuario and usuario.is_authenticated):
            return False
        # Todos pueden consultar; los docentes no crean ni modifican.
        if request.method in SAFE_METHODS:
            return True
        return usuario.is_superuser or usuario.rol in (
            Usuario.Rol.ADMINISTRADOR,
            Usuario.Rol.COORDINADOR,
            Usuario.Rol.ESTUDIANTE,
        )

    def has_object_permission(self, request, view, obj):
        """Limita el acceso por objeto según el rol del usuario."""
        usuario = request.user
        if usuario.is_superuser or usuario.rol in (
            Usuario.Rol.ADMINISTRADOR,
            Usuario.Rol.COORDINADOR,
        ):
            return True
        if usuario.rol == Usuario.Rol.DOCENTE:
            # El docente solo consulta las inscripciones de sus secciones.
            if request.method in SAFE_METHODS:
                return obj.seccion.docente_id == usuario.id
            return False
        return obj.estudiante_id == usuario.id
