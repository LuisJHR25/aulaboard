"""Configuración del admin para la estructura académica."""

from django.contrib import admin

from .models import Inscripcion, Materia, PeriodoAcademico, Seccion


@admin.register(PeriodoAcademico)
class PeriodoAcademicoAdmin(admin.ModelAdmin):
    """Administración de los períodos académicos."""

    list_display = ("nombre", "fecha_inicio", "fecha_fin", "activo")
    list_filter = ("activo",)
    search_fields = ("nombre",)


@admin.register(Materia)
class MateriaAdmin(admin.ModelAdmin):
    """Administración de las materias."""

    list_display = ("codigo", "nombre")
    search_fields = ("codigo", "nombre")


@admin.register(Seccion)
class SeccionAdmin(admin.ModelAdmin):
    """Administración de las secciones y su docente responsable."""

    list_display = ("codigo", "materia", "periodo", "docente")
    list_filter = ("periodo", "materia")
    search_fields = ("codigo", "materia__nombre", "docente__username")
    # Facilita asignar el docente desde el formulario de la sección.
    autocomplete_fields = ("docente",)


@admin.register(Inscripcion)
class InscripcionAdmin(admin.ModelAdmin):
    """Administración de las inscripciones de estudiantes a secciones."""

    list_display = ("estudiante", "seccion", "fecha_inscripcion")
    list_filter = ("seccion__periodo", "seccion__materia")
    search_fields = (
        "estudiante__username",
        "estudiante__email",
        "seccion__codigo",
    )
    autocomplete_fields = ("estudiante", "seccion")
