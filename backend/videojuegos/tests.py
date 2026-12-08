from datetime import date
from io import BytesIO
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import urlparse

from django.contrib.auth.models import User
from django.core.exceptions import ValidationError
from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management import call_command
from django.test import TestCase, override_settings
from PIL import Image
from rest_framework.test import APIClient

from .models import Videojuego
from .serializers import VideojuegoSerializer


class VideojuegoTests(TestCase):
    def test_comando_carga_quince_juegos_sin_duplicarlos(self):
        with TemporaryDirectory() as directorio:
            with override_settings(MEDIA_ROOT=directorio):
                call_command("cargar_videojuegos")
                call_command("cargar_videojuegos")

                videojuegos = Videojuego.objects.all()
                self.assertEqual(videojuegos.count(), 15)
                self.assertEqual(videojuegos.values("titulo").distinct().count(), 15)
                self.assertEqual(videojuegos.exclude(imagen="").count(), 15)

    def test_titulo_no_puede_contener_solo_espacios(self):
        videojuego = Videojuego(
            titulo="   ",
            descripcion="Descripción",
            genero="Aventura",
            plataforma="PC",
            desarrollador="Estudio",
            fecha_lanzamiento=date(2025, 1, 1),
        )

        with self.assertRaises(ValidationError):
            videojuego.full_clean()

    def test_api_rechaza_titulo_compuesto_solo_por_espacios(self):
        serializer = VideojuegoSerializer(
            data={
                "titulo": "   ",
                "descripcion": "Descripción",
                "genero": "Aventura",
                "plataforma": "PC",
                "desarrollador": "Estudio",
                "fecha_lanzamiento": "2025-01-01",
            }
        )

        self.assertFalse(serializer.is_valid())
        self.assertIn("titulo", serializer.errors)

    def test_listado_es_publico_y_escritura_requiere_autenticacion(self):
        client = APIClient()

        self.assertEqual(client.get("/api/catalogo/").status_code, 200)
        self.assertEqual(client.get("/api/videojuegos/").status_code, 200)
        self.assertEqual(
            client.post("/api/videojuegos/", {}).status_code,
            401,
        )

    def test_token_jwt_permite_eliminar_un_videojuego(self):
        usuario = User.objects.create_user(username="gestor", password="clave-segura")
        videojuego = Videojuego.objects.create(
            titulo="Juego",
            descripcion="Descripción",
            genero="Aventura",
            plataforma="PC",
            desarrollador="Estudio",
            fecha_lanzamiento=date(2025, 1, 1),
        )
        client = APIClient()
        token_response = client.post(
            "/api/token/",
            {"username": usuario.username, "password": "clave-segura"},
        )
        client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {token_response.data['access']}"
        )

        response = client.delete(f"/api/videojuegos/{videojuego.pk}/")

        self.assertEqual(response.status_code, 204)
        self.assertFalse(Videojuego.objects.filter(pk=videojuego.pk).exists())

    def test_token_jwt_permite_crear_y_editar_con_imagen(self):
        usuario = User.objects.create_user(username="gestor", password="clave-segura")
        client = APIClient()
        token_response = client.post(
            "/api/token/",
            {"username": usuario.username, "password": "clave-segura"},
        )
        client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {token_response.data['access']}"
        )
        imagen_buffer = BytesIO()
        Image.new("RGB", (1, 1)).save(imagen_buffer, format="JPEG")
        imagen = SimpleUploadedFile(
            "portada.jpg", imagen_buffer.getvalue(), content_type="image/jpeg"
        )

        with TemporaryDirectory() as directorio:
            with override_settings(MEDIA_ROOT=directorio):
                response = client.post(
                    "/api/videojuegos/",
                    {
                        "titulo": "Juego",
                        "descripcion": "Descripción",
                        "genero": "Aventura",
                        "plataforma": "PC",
                        "desarrollador": "Estudio",
                        "fecha_lanzamiento": "2025-01-01",
                        "imagen": imagen,
                    },
                    format="multipart",
                )
                self.assertEqual(response.status_code, 201)
                videojuego_id = response.data["id"]
                self.assertEqual(
                    urlparse(response.data["imagen"]).path,
                    "/media/videojuegos/portada.jpg",
                )
                self.assertTrue(
                    Path(directorio, "videojuegos", "portada.jpg").is_file()
                )

                respuesta_edicion = client.patch(
                    f"/api/videojuegos/{videojuego_id}/",
                    {"titulo": "Juego actualizado"},
                    format="multipart",
                )

        self.assertEqual(respuesta_edicion.status_code, 200)
        self.assertEqual(respuesta_edicion.data["titulo"], "Juego actualizado")
