from django.core.exceptions import ValidationError
from django.db import models


def validar_titulo(titulo):
    if not titulo.strip():
        raise ValidationError("El título no puede estar vacío.")


class Videojuego(models.Model):
    titulo = models.CharField(max_length=200, validators=[validar_titulo])
    descripcion = models.TextField()
    genero = models.CharField(max_length=100)
    plataforma = models.CharField(max_length=100)
    desarrollador = models.CharField(max_length=150)
    fecha_lanzamiento = models.DateField()
    imagen = models.ImageField(upload_to="videojuegos/")

    def __str__(self):
        return self.titulo
