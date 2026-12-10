"""Serializers de categorías y anuncios."""

from rest_framework import serializers

from academico.models import Seccion
from usuarios.models import Usuario

from .models import Anuncio, Categoria


class CategoriaSerializer(serializers.ModelSerializer):
    """Serializer de la categoría de anuncios."""

    class Meta:
        """Expone todos los campos de la categoría."""

        model = Categoria
        fields = "__all__"


class AnuncioSerializer(serializers.ModelSerializer):
    """Serializer del anuncio con datos de apoyo para el frontend."""

    autor = serializers.PrimaryKeyRelatedField(read_only=True)
    autor_nombre = serializers.SerializerMethodField()
    categoria_nombre = serializers.CharField(
        source="categoria.nombre",
        read_only=True,
    )
    seccion_codigo = serializers.CharField(source="seccion.codigo", read_only=True)
    materia_nombre = serializers.CharField(
        source="seccion.materia.nombre",
        read_only=True,
    )
    seccion = serializers.PrimaryKeyRelatedField(
        queryset=Seccion.objects.all(),
        required=False,
        allow_null=True,
    )

    class Meta:
        """Campos del anuncio y sus etiquetas legibles."""

        model = Anuncio
        fields = (
            "id",
            "titulo",
            "contenido",
            "categoria",
            "categoria_nombre",
            "autor",
            "autor_nombre",
            "seccion",
            "seccion_codigo",
            "materia_nombre",
            "publicado",
            "fecha_publicacion",
            "fecha_vencimiento",
            "fecha_actualizacion",
        )
        read_only_fields = (
            "autor",
            "fecha_publicacion",
            "fecha_actualizacion",
        )

    def get_autor_nombre(self, obj) -> str | None:
        """Devuelve el nombre completo del autor del anuncio."""
        if not obj.autor:
            return None
        return obj.autor.get_full_name() or obj.autor.username

    def validate(self, data):
        """Aplica las reglas de publicación según el rol del usuario.

        Los docentes deben publicar en una de sus secciones asignadas; la
        gestión puede publicar anuncios generales (sin sección) o por sección.
        """
        request = self.context.get("request")
        usuario = getattr(request, "user", None)
        if not usuario:
            return data

        if usuario.rol == Usuario.Rol.ESTUDIANTE:
            raise serializers.ValidationError(
                "Los estudiantes no pueden publicar anuncios."
            )

        seccion = data.get("seccion", getattr(self.instance, "seccion", None))
        if usuario.rol == Usuario.Rol.DOCENTE:
            if not seccion:
                raise serializers.ValidationError(
                    {"seccion": "Debes publicar en una de tus secciones."}
                )
            if seccion.docente_id != usuario.id:
                raise serializers.ValidationError(
                    {"seccion": "Solo puedes publicar en secciones asignadas a ti."}
                )
        return data
