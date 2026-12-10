"""Permisos reutilizables de la API de AulaBoard."""

from rest_framework.permissions import SAFE_METHODS, BasePermission

from .models import Usuario


def es_gestion(usuario):
    """Indica si el usuario pertenece a administración o coordinación."""
    return bool(
        usuario
        and usuario.is_authenticated
        and (
            usuario.is_superuser
            or usuario.rol
            in (
                Usuario.Rol.ADMINISTRADOR,
                Usuario.Rol.COORDINADOR,
            )
        )
    )


class LecturaAutenticadaEscrituraGestion(BasePermission):
    """Permite leer a cualquier usuario autenticado y escribir solo a la gestión.

    La gestión la forman el administrador y el coordinador académico. Los
    docentes y estudiantes pueden consultar el catálogo, pero no modificarlo.
    """

    message = "Solo administración o coordinación puede modificar este recurso."

    def has_permission(self, request, view):
        """Valida el método HTTP según el rol del usuario autenticado."""
        usuario = request.user
        if not (usuario and usuario.is_authenticated):
            return False
        # Las lecturas quedan abiertas a todos los usuarios autenticados.
        if request.method in SAFE_METHODS:
            return True
        # Las escrituras requieren un rol de gestión.
        return es_gestion(usuario)


class EsGestion(BasePermission):
    """Restringe el acceso completo a administración y coordinación."""

    message = "Solo administración o coordinación puede consultar este recurso."

    def has_permission(self, request, view):
        """Comprueba que el usuario autenticado tenga un rol de gestión."""
        return es_gestion(request.user)


def es_administrador(usuario):
    """Indica si el usuario pertenece exclusivamente a administración."""
    return bool(
        usuario
        and usuario.is_authenticated
        and (
            usuario.is_superuser
            or usuario.rol == Usuario.Rol.ADMINISTRADOR
        )
    )


class EsAdministrador(BasePermission):
    """Restringe el acceso completo al rol administrador."""

    message = "Solo administración puede consultar este recurso."

    def has_permission(self, request, view):
        """Comprueba que el usuario autenticado sea administrador."""
        return es_administrador(request.user)
