"""Configuración del admin para categorías y anuncios."""

from django.contrib import admin

from .models import Anuncio, Categoria


@admin.register(Categoria)
class CategoriaAdmin(admin.ModelAdmin):
    """Administración de las categorías de anuncios."""

    list_display = ("nombre",)
    search_fields = ("nombre",)


@admin.register(Anuncio)
class AnuncioAdmin(admin.ModelAdmin):
    """Administración de los anuncios académicos."""

    list_display = (
        "titulo",
        "categoria",
        "seccion",
        "autor",
        "publicado",
        "fecha_publicacion",
    )
    list_filter = ("publicado", "categoria", "seccion__periodo")
    search_fields = ("titulo", "contenido", "autor__username")
    autocomplete_fields = ("categoria", "autor", "seccion")
