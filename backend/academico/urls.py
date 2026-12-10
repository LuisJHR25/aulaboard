"""Rutas de la API de estructura académica."""

from django.urls import include, path
from rest_framework.routers import DefaultRouter

from . import views

# El router genera automáticamente las rutas CRUD de cada ViewSet.
router = DefaultRouter()
router.register("periodos", views.PeriodoAcademicoViewSet, basename="periodos")
router.register("materias", views.MateriaViewSet, basename="materias")
router.register("secciones", views.SeccionViewSet, basename="secciones")
router.register("inscripciones", views.InscripcionViewSet, basename="inscripciones")

urlpatterns = [
    path("", include(router.urls)),
]
