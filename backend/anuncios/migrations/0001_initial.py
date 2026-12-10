"""Estructura inicial de categorías y anuncios."""

from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    initial = True

    dependencies = [
        ("academico", "0001_initial"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name="Categoria",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True,
                        primary_key=True,
                        serialize=False,
                        verbose_name="ID",
                    ),
                ),
                (
                    "nombre",
                    models.CharField(
                        max_length=80,
                        unique=True,
                        verbose_name="Nombre",
                    ),
                ),
                ("descripcion", models.TextField(blank=True, verbose_name="Descripción")),
            ],
            options={
                "verbose_name": "categoría",
                "verbose_name_plural": "categorías",
                "ordering": ["nombre"],
            },
        ),
        migrations.CreateModel(
            name="Anuncio",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True,
                        primary_key=True,
                        serialize=False,
                        verbose_name="ID",
                    ),
                ),
                ("titulo", models.CharField(max_length=150, verbose_name="Título")),
                ("contenido", models.TextField(verbose_name="Contenido")),
                (
                    "publicado",
                    models.BooleanField(default=True, verbose_name="Publicado"),
                ),
                (
                    "fecha_publicacion",
                    models.DateTimeField(
                        auto_now_add=True,
                        verbose_name="Fecha de publicación",
                    ),
                ),
                (
                    "fecha_vencimiento",
                    models.DateField(
                        blank=True,
                        null=True,
                        verbose_name="Fecha de vencimiento",
                    ),
                ),
                (
                    "fecha_actualizacion",
                    models.DateTimeField(
                        auto_now=True,
                        verbose_name="Última actualización",
                    ),
                ),
                (
                    "autor",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="anuncios_publicados",
                        to=settings.AUTH_USER_MODEL,
                        verbose_name="Autor",
                    ),
                ),
                (
                    "categoria",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="anuncios",
                        to="anuncios.categoria",
                        verbose_name="Categoría",
                    ),
                ),
                (
                    "seccion",
                    models.ForeignKey(
                        blank=True,
                        help_text=(
                            "Déjala vacía para publicar un anuncio general de la carrera."
                        ),
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="anuncios",
                        to="academico.seccion",
                        verbose_name="Sección",
                    ),
                ),
            ],
            options={
                "verbose_name": "anuncio",
                "verbose_name_plural": "anuncios",
                "ordering": ["-fecha_publicacion"],
            },
        ),
    ]
