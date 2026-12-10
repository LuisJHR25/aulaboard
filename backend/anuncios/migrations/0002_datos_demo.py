"""Carga categorías y anuncios de demostración para probar la API.

Solo para desarrollo: usa las cuentas demo de ``usuarios/0003`` y las
secciones de ``academico/0002``. Incluye anuncios generales (de coordinación
y administración) y anuncios de sección publicados por el docente.
"""

from django.db import migrations


CATEGORIAS = (
    ("Académicos", "Información sobre clases, evaluaciones y contenidos."),
    ("Administrativos", "Procesos, inscripciones y trámites."),
    ("Eventos", "Charlas, talleres y actividades de la carrera."),
    ("Becas", "Convocatorias y ayudas económicas."),
)

ANUNCIOS = (
    {
        "titulo": "Bienvenida al período 2026-I",
        "contenido": (
            "Iniciamos el período académico 2026-I. Revisa los horarios de tus "
            "secciones y mantente atento a los anuncios de cada materia."
        ),
        "categoria": "Académicos",
        "autor": "coordinador",
        "seccion": None,
    },
    {
        "titulo": "Calendario de inscripciones",
        "contenido": (
            "El proceso de inscripción estará abierto durante las dos primeras "
            "semanas del período. Consulta con coordinación si tienes dudas."
        ),
        "categoria": "Administrativos",
        "autor": "admin",
        "seccion": None,
    },
    {
        "titulo": "Primera asignación de Programación I",
        "contenido": (
            "La primera asignación de Programación I se publicará el viernes. "
            "Revisa el material de la sección antes de la clase."
        ),
        "categoria": "Académicos",
        "autor": "docente",
        "seccion": ("FS-01", "INF-101"),
    },
    {
        "titulo": "Laboratorio de Base de Datos",
        "contenido": (
            "El laboratorio de esta semana se trabajará con consultas SQL. "
            "Trae tu entorno configurado."
        ),
        "categoria": "Académicos",
        "autor": "docente",
        "seccion": ("M-01", "INF-201"),
    },
)


def crear_datos_demo(apps, schema_editor):
    """Crea o reutiliza categorías y anuncios de demostración."""
    Categoria = apps.get_model("anuncios", "Categoria")
    Anuncio = apps.get_model("anuncios", "Anuncio")
    Seccion = apps.get_model("academico", "Seccion")
    Usuario = apps.get_model("usuarios", "Usuario")
    db_alias = schema_editor.connection.alias

    categorias = {}
    for nombre, descripcion in CATEGORIAS:
        categoria, _ = Categoria.objects.using(db_alias).get_or_create(
            nombre=nombre,
            defaults={"descripcion": descripcion},
        )
        categorias[nombre] = categoria

    for datos in ANUNCIOS:
        autor = Usuario.objects.using(db_alias).filter(
            username=datos["autor"],
        ).first()

        seccion = None
        if datos["seccion"]:
            codigo, codigo_materia = datos["seccion"]
            seccion = Seccion.objects.using(db_alias).filter(
                codigo=codigo,
                materia__codigo=codigo_materia,
            ).first()

        Anuncio.objects.using(db_alias).get_or_create(
            titulo=datos["titulo"],
            defaults={
                "contenido": datos["contenido"],
                "categoria": categorias[datos["categoria"]],
                "autor": autor,
                "seccion": seccion,
                "publicado": True,
            },
        )


def borrar_datos_demo(apps, schema_editor):
    """Elimina solo los registros creados por esta migración."""
    Categoria = apps.get_model("anuncios", "Categoria")
    Anuncio = apps.get_model("anuncios", "Anuncio")
    db_alias = schema_editor.connection.alias

    Anuncio.objects.using(db_alias).filter(
        titulo__in=[datos["titulo"] for datos in ANUNCIOS],
    ).delete()
    Categoria.objects.using(db_alias).filter(
        nombre__in=[nombre for nombre, _ in CATEGORIAS],
    ).delete()


class Migration(migrations.Migration):
    dependencies = [
        ("anuncios", "0001_initial"),
        ("academico", "0002_datos_demo"),
        ("usuarios", "0003_usuarios_demo"),
    ]

    operations = [
        migrations.RunPython(crear_datos_demo, borrar_datos_demo),
    ]
