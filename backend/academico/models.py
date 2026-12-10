"""Modelos de la estructura académica de AulaBoard.

La estructura relaciona períodos, materias y secciones, y registra qué
docente dicta cada sección y qué estudiantes están inscritos en ella.
"""

from django.conf import settings
from django.db import models


class PeriodoAcademico(models.Model):
    """Período lectivo durante el cual se ofrecen las secciones."""

    nombre = models.CharField("Nombre", max_length=100, unique=True)
    fecha_inicio = models.DateField("Fecha de inicio")
    fecha_fin = models.DateField("Fecha de fin")
    activo = models.BooleanField("Activo", default=False)

    class Meta:
        """Ordena los períodos del más reciente al más antiguo."""

        verbose_name = "período académico"
        verbose_name_plural = "períodos académicos"
        ordering = ["-fecha_inicio"]

    def __str__(self):
        """Muestra el nombre del período."""
        return self.nombre


class Materia(models.Model):
    """Asignatura que se dicta en una o varias secciones."""

    codigo = models.CharField("Código", max_length=20, unique=True)
    nombre = models.CharField("Nombre", max_length=120)
    descripcion = models.TextField("Descripción", blank=True)

    class Meta:
        """Ordena las materias por nombre."""

        verbose_name = "materia"
        verbose_name_plural = "materias"
        ordering = ["nombre"]

    def __str__(self):
        """Muestra el código y el nombre de la materia."""
        return f"{self.codigo} - {self.nombre}"


class Seccion(models.Model):
    """Sección de una materia dentro de un período académico."""

    codigo = models.CharField("Código", max_length=20)
    materia = models.ForeignKey(
        Materia,
        verbose_name="Materia",
        related_name="secciones",
        on_delete=models.CASCADE,
    )
    periodo = models.ForeignKey(
        PeriodoAcademico,
        verbose_name="Período",
        related_name="secciones",
        on_delete=models.CASCADE,
    )
    docente = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        verbose_name="Docente",
        related_name="secciones_asignadas",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        limit_choices_to={"rol": "DOC"},
        help_text="Docente responsable de publicar anuncios en la sección.",
    )

    class Meta:
        """Evita secciones repetidas y ordena por materia y código."""

        verbose_name = "sección"
        verbose_name_plural = "secciones"
        unique_together = ("materia", "periodo", "codigo")
        ordering = ["materia__nombre", "codigo"]

    def __str__(self):
        """Muestra materia, período y código de la sección."""
        return f"{self.materia.nombre} {self.codigo} ({self.periodo.nombre})"


class Inscripcion(models.Model):
    """Vínculo entre un estudiante y una sección que decide seguir."""

    estudiante = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        verbose_name="Estudiante",
        related_name="inscripciones",
        on_delete=models.CASCADE,
        limit_choices_to={"rol": "EST"},
    )
    seccion = models.ForeignKey(
        Seccion,
        verbose_name="Sección",
        related_name="inscripciones",
        on_delete=models.CASCADE,
    )
    fecha_inscripcion = models.DateTimeField("Fecha de inscripción", auto_now_add=True)

    class Meta:
        """Un estudiante no puede inscribirse dos veces en la misma sección."""

        verbose_name = "inscripción"
        verbose_name_plural = "inscripciones"
        unique_together = ("estudiante", "seccion")
        ordering = ["-fecha_inscripcion"]

    def __str__(self):
        """Muestra el estudiante y la sección inscrita."""
        return f"{self.estudiante} -> {self.seccion}"
