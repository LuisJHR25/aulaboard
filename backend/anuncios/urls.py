"""Rutas de la API de anuncios."""

from django.urls import include, path
from rest_framework.routers import DefaultRouter

from . import views

# El router genera las rutas CRUD de categorías y anuncios.
router = DefaultRouter()
router.register("categorias", views.CategoriaViewSet, basename="categorias")
router.register("anuncios", views.AnuncioViewSet, basename="anuncios")

urlpatterns = [
    path("", include(router.urls)),
]
