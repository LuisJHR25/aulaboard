"""Configuración de la aplicación de anuncios."""

from django.apps import AppConfig


class AnunciosConfig(AppConfig):
    """Define los valores base de la aplicación anuncios."""

    default_auto_field = "django.db.models.BigAutoField"
    name = "anuncios"
    verbose_name = "Anuncios"
