"""Rutas de la API de autenticación de AulaBoard."""

from django.urls import path

from . import api_views

urlpatterns = [
    # Inicio de sesión: entrega el par de tokens access/refresh.
    path(
        "token/",
        api_views.TokenObtainPairViewES.as_view(),
        name="api_token_obtain_pair",
    ),
    # Renovación del token de acceso sin volver a enviar las credenciales.
    path(
        "token/refresh/",
        api_views.TokenRefreshViewES.as_view(),
        name="api_token_refresh",
    ),
    # Registro público de estudiantes.
    path("registro/", api_views.RegistroAPIView.as_view(), name="api_registro"),
    # Perfil del usuario autenticado.
    path("me/", api_views.MeAPIView.as_view(), name="api_me"),
    # Usuarios activos para los selectores del panel de gestión.
    path(
        "usuarios/",
        api_views.UsuarioListAPIView.as_view(),
        name="api_usuarios",
    ),
    # Estadísticas globales exclusivas del administrador.
    path(
        "estadisticas/",
        api_views.EstadisticasAPIView.as_view(),
        name="api_estadisticas",
    ),
]
