"""Carga datos académicos de demostración para probar la API.

Solo para desarrollo: crea un período, tres materias, tres secciones y dos
inscripciones del usuario ``estudiante``. Se apoya en las cuentas demo que
crea ``usuarios/0003_usuarios_demo``.
"""

from datetime import date

from django.db import migrations


PERIODO = {
    "nombre": "2026-I",
    "fecha_inicio": date(2026, 1, 15),
    "fecha_fin": date(2026, 6, 30),
    "activo": True,
}

MATERIAS = (
    ("INF-101", "Programación I", "Fundamentos de programación y algoritmos."),
    ("INF-201", "Base de Datos", "Modelado y consultas de bases de datos relacionales."),
    ("INF-301", "Ingeniería de Software", "Proceso, diseño y calidad de software."),
)

SECCIONES = (
    ("FS-01", "INF-101"),
    ("M-01", "INF-201"),
    ("T-01", "INF-301"),
)


def crear_datos_demo(apps, schema_editor):
    """Crea o reutiliza la estructura académica de demostración."""
    PeriodoAcademico = apps.get_model("academico", "PeriodoAcademico")
    Materia = apps.get_model("academico", "Materia")
    Seccion = apps.get_model("academico", "Seccion")
    Inscripcion = apps.get_model("academico", "Inscripcion")
    Usuario = apps.get_model("usuarios", "Usuario")
    db_alias = schema_editor.connection.alias

    periodo, _ = PeriodoAcademico.objects.using(db_alias).get_or_create(
        nombre=PERIODO["nombre"],
        defaults={
            "fecha_inicio": PERIODO["fecha_inicio"],
            "fecha_fin": PERIODO["fecha_fin"],
            "activo": PERIODO["activo"],
        },
    )

    materias = {}
    for codigo, nombre, descripcion in MATERIAS:
        materia, _ = Materia.objects.using(db_alias).get_or_create(
            codigo=codigo,
            defaults={"nombre": nombre, "descripcion": descripcion},
        )
        materias[codigo] = materia

    docente = Usuario.objects.using(db_alias).filter(
        username="docente",
        rol="DOC",
    ).first()

    secciones = {}
    for codigo, codigo_materia in SECCIONES:
        seccion, _ = Seccion.objects.using(db_alias).get_or_create(
            materia=materias[codigo_materia],
            periodo=periodo,
            codigo=codigo,
            defaults={"docente": docente},
        )
        secciones[codigo] = seccion

    estudiante = Usuario.objects.using(db_alias).filter(
        username="estudiante",
        rol="EST",
    ).first()
    if estudiante:
        for codigo in ("FS-01", "M-01"):
            Inscripcion.objects.using(db_alias).get_or_create(
                estudiante=estudiante,
                seccion=secciones[codigo],
            )


def borrar_datos_demo(apps, schema_editor):
    """Elimina solo los registros creados por esta migración."""
    PeriodoAcademico = apps.get_model("academico", "PeriodoAcademico")
    Materia = apps.get_model("academico", "Materia")
    Seccion = apps.get_model("academico", "Seccion")
    Inscripcion = apps.get_model("academico", "Inscripcion")
    db_alias = schema_editor.connection.alias

    secciones = Seccion.objects.using(db_alias).filter(
        codigo__in=[codigo for codigo, _ in SECCIONES],
        periodo__nombre=PERIODO["nombre"],
    )
    Inscripcion.objects.using(db_alias).filter(seccion__in=secciones).delete()
    secciones.delete()
    Materia.objects.using(db_alias).filter(
        codigo__in=[codigo for codigo, _, _ in MATERIAS],
    ).delete()
    PeriodoAcademico.objects.using(db_alias).filter(
        nombre=PERIODO["nombre"],
    ).delete()


class Migration(migrations.Migration):
    dependencies = [
        ("academico", "0001_initial"),
        ("usuarios", "0003_usuarios_demo"),
    ]

    operations = [
        migrations.RunPython(crear_datos_demo, borrar_datos_demo),
    ]
