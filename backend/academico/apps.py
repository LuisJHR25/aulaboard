"""Configuración de la aplicación de estructura académica."""

from django.apps import AppConfig


class AcademicoConfig(AppConfig):
    """Define los valores base de la aplicación academico."""

    default_auto_field = "django.db.models.BigAutoField"
    name = "academico"
    verbose_name = "Estructura académica"
