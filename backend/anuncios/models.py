"""Modelos de anuncios académicos de AulaBoard.

Un anuncio pertenece a una categoría y a una sección. Cuando no tiene
sección se considera un anuncio general para toda la carrera.
"""

from django.conf import settings
from django.db import models

from academico.models import Seccion


class Categoria(models.Model):
    """Categoría temática que agrupa los anuncios."""

    nombre = models.CharField("Nombre", max_length=80, unique=True)
    descripcion = models.TextField("Descripción", blank=True)

    class Meta:
        """Ordena las categorías por nombre."""

        verbose_name = "categoría"
        verbose_name_plural = "categorías"
        ordering = ["nombre"]

    def __str__(self):
        """Muestra el nombre de la categoría."""
        return self.nombre


class Anuncio(models.Model):
    """Comunicado publicado por un docente o por la gestión académica."""

    titulo = models.CharField("Título", max_length=150)
    contenido = models.TextField("Contenido")
    categoria = models.ForeignKey(
        Categoria,
        verbose_name="Categoría",
        related_name="anuncios",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    autor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        verbose_name="Autor",
        related_name="anuncios_publicados",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    seccion = models.ForeignKey(
        Seccion,
        verbose_name="Sección",
        related_name="anuncios",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        help_text="Déjala vacía para publicar un anuncio general de la carrera.",
    )
    publicado = models.BooleanField("Publicado", default=True)
    fecha_publicacion = models.DateTimeField("Fecha de publicación", auto_now_add=True)
    fecha_vencimiento = models.DateField(
        "Fecha de vencimiento",
        null=True,
        blank=True,
    )
    fecha_actualizacion = models.DateTimeField(
        "Última actualización",
        auto_now=True,
    )

    class Meta:
        """Muestra primero los anuncios más recientes."""

        verbose_name = "anuncio"
        verbose_name_plural = "anuncios"
        ordering = ["-fecha_publicacion"]

    def __str__(self):
        """Muestra el título del anuncio."""
        return self.titulo
