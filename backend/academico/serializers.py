"""Serializers de la estructura académica."""

from rest_framework import serializers

from usuarios.models import Usuario

from .models import Inscripcion, Materia, PeriodoAcademico, Seccion


class PeriodoAcademicoSerializer(serializers.ModelSerializer):
    """Serializer del período académico."""

    class Meta:
        """Expone todos los campos del período."""

        model = PeriodoAcademico
        fields = "__all__"

    def validate(self, data):
        """Comprueba que la fecha de fin no sea anterior al inicio."""
        inicio = data.get("fecha_inicio", getattr(self.instance, "fecha_inicio", None))
        fin = data.get("fecha_fin", getattr(self.instance, "fecha_fin", None))
        if inicio and fin and fin < inicio:
            raise serializers.ValidationError(
                {"fecha_fin": "La fecha de fin no puede ser anterior al inicio."}
            )
        return data


class MateriaSerializer(serializers.ModelSerializer):
    """Serializer de la materia."""

    class Meta:
        """Expone todos los campos de la materia."""

        model = Materia
        fields = "__all__"


class SeccionSerializer(serializers.ModelSerializer):
    """Serializer de la sección con datos de apoyo para el frontend."""

    materia_nombre = serializers.CharField(source="materia.nombre", read_only=True)
    periodo_nombre = serializers.CharField(source="periodo.nombre", read_only=True)
    docente_nombre = serializers.SerializerMethodField()

    class Meta:
        """Campos de la sección y sus etiquetas legibles."""

        model = Seccion
        fields = (
            "id",
            "codigo",
            "materia",
            "materia_nombre",
            "periodo",
            "periodo_nombre",
            "docente",
            "docente_nombre",
        )

    def get_docente_nombre(self, obj) -> str | None:
        """Devuelve el nombre del docente o ``None`` si no está asignado."""
        if not obj.docente:
            return None
        return obj.docente.get_full_name() or obj.docente.username

    def validate(self, data):
        """Garantiza que el usuario asignado como docente tenga ese rol."""
        docente = data.get("docente", getattr(self.instance, "docente", None))
        if docente and docente.rol != Usuario.Rol.DOCENTE:
            raise serializers.ValidationError(
                {"docente": "El usuario asignado debe tener rol Docente."}
            )
        return data


class InscripcionSerializer(serializers.ModelSerializer):
    """Serializer de la inscripción de un estudiante a una sección."""

    estudiante = serializers.PrimaryKeyRelatedField(
        queryset=Usuario.objects.filter(rol=Usuario.Rol.ESTUDIANTE),
        required=False,
    )
    estudiante_nombre = serializers.SerializerMethodField()
    seccion_codigo = serializers.CharField(source="seccion.codigo", read_only=True)
    materia_nombre = serializers.CharField(
        source="seccion.materia.nombre",
        read_only=True,
    )
    periodo_nombre = serializers.CharField(
        source="seccion.periodo.nombre",
        read_only=True,
    )

    class Meta:
        """Campos de la inscripción y datos de apoyo."""

        model = Inscripcion
        fields = (
            "id",
            "estudiante",
            "estudiante_nombre",
            "seccion",
            "seccion_codigo",
            "materia_nombre",
            "periodo_nombre",
            "fecha_inscripcion",
        )
        read_only_fields = ("fecha_inscripcion",)
        # La validación manual permite que el estudiante se inscriba sin
        # enviar su propio ID; el validador automático lo exigiría.
        validators = []

    def get_estudiante_nombre(self, obj) -> str:
        """Devuelve el nombre completo del estudiante."""
        return obj.estudiante.get_full_name() or obj.estudiante.username

    def validate(self, data):
        """Asigna el estudiante y evita inscripciones duplicadas.

        Si el solicitante es estudiante, se inscribe a sí mismo; la gestión
        puede indicar el estudiante explícitamente.
        """
        request = self.context.get("request")
        usuario = getattr(request, "user", None)
        if usuario and usuario.rol == Usuario.Rol.ESTUDIANTE:
            data["estudiante"] = usuario

        estudiante = data.get("estudiante", getattr(self.instance, "estudiante", None))
        seccion = data.get("seccion", getattr(self.instance, "seccion", None))
        if not estudiante:
            raise serializers.ValidationError(
                {"estudiante": "Debes indicar el estudiante de la inscripción."}
            )
        if seccion:
            existentes = Inscripcion.objects.filter(
                estudiante=estudiante,
                seccion=seccion,
            )
            if self.instance:
                existentes = existentes.exclude(pk=self.instance.pk)
            if existentes.exists():
                raise serializers.ValidationError(
                    "Ya existe una inscripción para ese estudiante en esa sección."
                )
        return data
