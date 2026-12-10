"""Estructura inicial de períodos, materias, secciones e inscripciones."""

from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    initial = True

    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name="Materia",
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
                    "codigo",
                    models.CharField(
                        max_length=20,
                        unique=True,
                        verbose_name="Código",
                    ),
                ),
                ("nombre", models.CharField(max_length=120, verbose_name="Nombre")),
                ("descripcion", models.TextField(blank=True, verbose_name="Descripción")),
            ],
            options={
                "verbose_name": "materia",
                "verbose_name_plural": "materias",
                "ordering": ["nombre"],
            },
        ),
        migrations.CreateModel(
            name="PeriodoAcademico",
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
                        max_length=100,
                        unique=True,
                        verbose_name="Nombre",
                    ),
                ),
                ("fecha_inicio", models.DateField(verbose_name="Fecha de inicio")),
                ("fecha_fin", models.DateField(verbose_name="Fecha de fin")),
                (
                    "activo",
                    models.BooleanField(default=False, verbose_name="Activo"),
                ),
            ],
            options={
                "verbose_name": "período académico",
                "verbose_name_plural": "períodos académicos",
                "ordering": ["-fecha_inicio"],
            },
        ),
        migrations.CreateModel(
            name="Seccion",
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
                ("codigo", models.CharField(max_length=20, verbose_name="Código")),
                (
                    "docente",
                    models.ForeignKey(
                        blank=True,
                        help_text=(
                            "Docente responsable de publicar anuncios en la sección."
                        ),
                        limit_choices_to={"rol": "DOC"},
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="secciones_asignadas",
                        to=settings.AUTH_USER_MODEL,
                        verbose_name="Docente",
                    ),
                ),
                (
                    "materia",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="secciones",
                        to="academico.materia",
                        verbose_name="Materia",
                    ),
                ),
                (
                    "periodo",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="secciones",
                        to="academico.periodoacademico",
                        verbose_name="Período",
                    ),
                ),
            ],
            options={
                "verbose_name": "sección",
                "verbose_name_plural": "secciones",
                "ordering": ["materia__nombre", "codigo"],
                "unique_together": {("materia", "periodo", "codigo")},
            },
        ),
        migrations.CreateModel(
            name="Inscripcion",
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
                    "fecha_inscripcion",
                    models.DateTimeField(
                        auto_now_add=True,
                        verbose_name="Fecha de inscripción",
                    ),
                ),
                (
                    "estudiante",
                    models.ForeignKey(
                        limit_choices_to={"rol": "EST"},
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="inscripciones",
                        to=settings.AUTH_USER_MODEL,
                        verbose_name="Estudiante",
                    ),
                ),
                (
                    "seccion",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="inscripciones",
                        to="academico.seccion",
                        verbose_name="Sección",
                    ),
                ),
            ],
            options={
                "verbose_name": "inscripción",
                "verbose_name_plural": "inscripciones",
                "ordering": ["-fecha_inscripcion"],
                "unique_together": {("estudiante", "seccion")},
            },
        ),
    ]
