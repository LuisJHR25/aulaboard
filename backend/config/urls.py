"""Rutas principales del proyecto AulaBoard."""

from django.contrib import admin
from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView

# Textos visibles en el panel de administración de Django.
admin.site.site_header = "AulaBoard - Administración"
admin.site.site_title = "AulaBoard"
admin.site.index_title = "Panel de administración"

urlpatterns = [
    # Panel administrativo de Django.
    path("admin/", admin.site.urls),
    # Documentación de la API en OpenAPI 3 y Swagger UI.
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path(
        "api/docs/",
        SpectacularSwaggerView.as_view(url_name="schema"),
        name="swagger-ui",
    ),
    # API REST: autenticación JWT, estructura académica y anuncios.
    path("api/auth/", include("usuarios.api_urls")),
    path("api/academico/", include("academico.urls")),
    path("api/anuncios/", include("anuncios.urls")),
    # Rutas públicas, de autenticación y paneles de la aplicación.
    path("", include("usuarios.urls")),
]
