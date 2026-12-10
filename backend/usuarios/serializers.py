"""Serializers de usuarios para la API REST."""

from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers

from .models import Usuario


class TokenObtainPairRequestSerializer(serializers.Serializer):
    """Credenciales aceptadas por el endpoint de inicio de sesión."""

    username = serializers.CharField()
    password = serializers.CharField(write_only=True)


class TokenObtainPairResponseSerializer(serializers.Serializer):
    """Par de tokens JWT devuelto al iniciar sesión."""

    access = serializers.CharField()
    refresh = serializers.CharField()


class TokenRefreshRequestSerializer(serializers.Serializer):
    """Token de refresco enviado para renovar el acceso."""

    refresh = serializers.CharField()


class TokenRefreshResponseSerializer(serializers.Serializer):
    """Nuevo token de acceso devuelto tras el refresco."""

    access = serializers.CharField()


class UsuarioSerializer(serializers.ModelSerializer):
    """Representa al usuario autenticado y su rol académico."""

    rol_display = serializers.CharField(
        source="get_rol_display",
        read_only=True,
    )
    nombre = serializers.SerializerMethodField()

    class Meta:
        """Campos expuestos por el endpoint ``/api/auth/me/``."""

        model = Usuario
        fields = (
            "id",
            "username",
            "first_name",
            "last_name",
            "nombre",
            "email",
            "rol",
            "rol_display",
        )
        read_only_fields = fields

    def get_nombre(self, obj) -> str:
        """Devuelve el nombre completo o, si falta, el nombre de usuario."""
        return obj.get_full_name() or obj.username


class RegistroSerializer(serializers.ModelSerializer):
    """Registro público de estudiantes mediante la API.

    El rol se asigna siempre como Estudiante; los demás roles se gestionan
    desde Django Admin para evitar que un visitante se otorgue privilegios.
    """

    password = serializers.CharField(
        write_only=True,
        min_length=8,
        style={"input_type": "password"},
        label="Contraseña",
    )
    password2 = serializers.CharField(
        write_only=True,
        style={"input_type": "password"},
        label="Confirmar contraseña",
    )

    class Meta:
        """Campos aceptados durante el registro."""

        model = Usuario
        fields = (
            "username",
            "first_name",
            "last_name",
            "email",
            "password",
            "password2",
        )
        extra_kwargs = {
            "first_name": {"required": True},
            "last_name": {"required": True},
            "email": {"required": True},
        }

    def validate_email(self, value):
        """Normaliza el correo y evita cuentas duplicadas."""
        email = value.strip().lower()
        if Usuario.objects.filter(email__iexact=email).exists():
            raise serializers.ValidationError(
                "Ya existe una cuenta registrada con este correo electrónico."
            )
        return email

    def validate(self, data):
        """Comprueba que las contraseñas coincidan y cumplan las reglas."""
        if data["password"] != data["password2"]:
            raise serializers.ValidationError(
                {"password2": "Las contraseñas no coinciden."}
            )
        # Reutiliza los validadores de contraseña configurados en Django.
        try:
            validate_password(data["password"])
        except DjangoValidationError as error:
            raise serializers.ValidationError({"password": list(error.messages)})
        return data

    def create(self, validated_data):
        """Crea la cuenta con rol Estudiante y contraseña cifrada."""
        validated_data.pop("password2")
        password = validated_data.pop("password")
        usuario = Usuario(**validated_data, rol=Usuario.Rol.ESTUDIANTE)
        usuario.email = usuario.email.lower()
        usuario.set_password(password)
        usuario.save()
        return usuario


class EstadisticasUsuariosSerializer(serializers.Serializer):
    """Totales de usuarios usados por el panel administrativo."""

    total = serializers.IntegerField()
    activos = serializers.IntegerField()
    inactivos = serializers.IntegerField()
    estudiantes_activos = serializers.IntegerField()
    docentes_activos = serializers.IntegerField()
    coordinadores_activos = serializers.IntegerField()
    administradores_activos = serializers.IntegerField()


class EstadisticasAcademicasSerializer(serializers.Serializer):
    """Totales de períodos, materias, secciones e inscripciones."""

    periodos = serializers.IntegerField()
    periodos_activos = serializers.IntegerField()
    periodo_activo = serializers.CharField(allow_null=True)
    materias = serializers.IntegerField()
    secciones = serializers.IntegerField()
    inscripciones = serializers.IntegerField()
    secciones_sin_docente = serializers.IntegerField()
    estudiantes_sin_inscripcion = serializers.IntegerField()


class EstadisticasAnunciosSerializer(serializers.Serializer):
    """Totales de anuncios y categorías."""

    total = serializers.IntegerField()
    publicados = serializers.IntegerField()
    borradores = serializers.IntegerField()
    generales = serializers.IntegerField()
    por_seccion = serializers.IntegerField()
    categorias = serializers.IntegerField()


class EstadisticasSerializer(serializers.Serializer):
    """Respuesta completa del endpoint de estadísticas globales."""

    usuarios = EstadisticasUsuariosSerializer()
    academico = EstadisticasAcademicasSerializer()
    anuncios = EstadisticasAnunciosSerializer()
