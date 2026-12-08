from datetime import date
from io import BytesIO

from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand
from django.utils.text import slugify
from PIL import Image, ImageDraw, ImageFont

from videojuegos.models import Videojuego


JUEGOS = [
    {
        "titulo": "The Legend of Zelda: Breath of the Wild",
        "descripcion": "Explora Hyrule en una aventura de mundo abierto y descubre sus secretos.",
        "genero": "Aventura",
        "plataforma": "Nintendo Switch / Wii U",
        "desarrollador": "Nintendo EPD",
        "fecha_lanzamiento": date(2017, 3, 3),
    },
    {
        "titulo": "Super Mario Odyssey",
        "descripcion": "Acompaña a Mario en una aventura de plataformas por reinos diversos.",
        "genero": "Plataformas",
        "plataforma": "Nintendo Switch",
        "desarrollador": "Nintendo EPD",
        "fecha_lanzamiento": date(2017, 10, 27),
    },
    {
        "titulo": "Elden Ring",
        "descripcion": "Recorre las Tierras Intermedias en este juego de rol y acción.",
        "genero": "RPG de acción",
        "plataforma": "PC / PS5 / Xbox Series / PS4 / Xbox One",
        "desarrollador": "FromSoftware",
        "fecha_lanzamiento": date(2022, 2, 25),
    },
    {
        "titulo": "Minecraft",
        "descripcion": "Construye, explora y sobrevive en un mundo compuesto por bloques.",
        "genero": "Sandbox",
        "plataforma": "PC / Consolas / Móvil",
        "desarrollador": "Mojang Studios",
        "fecha_lanzamiento": date(2011, 11, 18),
    },
    {
        "titulo": "Stardew Valley",
        "descripcion": "Cultiva una granja, conoce a sus habitantes y explora sus alrededores.",
        "genero": "Simulación / RPG",
        "plataforma": "PC / Consolas / Móvil",
        "desarrollador": "ConcernedApe",
        "fecha_lanzamiento": date(2016, 2, 26),
    },
    {
        "titulo": "Hades",
        "descripcion": "Lucha para escapar del inframundo en esta aventura roguelike.",
        "genero": "Roguelike / Acción",
        "plataforma": "PC / Nintendo Switch / PS4 / PS5 / Xbox",
        "desarrollador": "Supergiant Games",
        "fecha_lanzamiento": date(2020, 9, 17),
    },
    {
        "titulo": "Celeste",
        "descripcion": "Supera desafiantes niveles de plataformas durante el ascenso a una montaña.",
        "genero": "Plataformas",
        "plataforma": "PC / Nintendo Switch / PS4 / Xbox One",
        "desarrollador": "Matt Makes Games",
        "fecha_lanzamiento": date(2018, 1, 25),
    },
    {
        "titulo": "Portal 2",
        "descripcion": "Resuelve acertijos espaciales usando portales y herramientas de laboratorio.",
        "genero": "Puzles",
        "plataforma": "PC / PS3 / Xbox 360",
        "desarrollador": "Valve",
        "fecha_lanzamiento": date(2011, 4, 19),
    },
    {
        "titulo": "Red Dead Redemption 2",
        "descripcion": "Vive una historia de mundo abierto en el oeste estadounidense.",
        "genero": "Acción / Aventura",
        "plataforma": "PS4 / Xbox One / PC",
        "desarrollador": "Rockstar Studios",
        "fecha_lanzamiento": date(2018, 10, 26),
    },
    {
        "titulo": "Grand Theft Auto V",
        "descripcion": "Explora Los Santos y sigue las historias de tres protagonistas.",
        "genero": "Acción / Aventura",
        "plataforma": "PC / PS5 / Xbox Series / PS4 / Xbox One",
        "desarrollador": "Rockstar North",
        "fecha_lanzamiento": date(2013, 9, 17),
    },
    {
        "titulo": "Hollow Knight",
        "descripcion": "Explora un vasto reino subterráneo en esta aventura metroidvania.",
        "genero": "Metroidvania",
        "plataforma": "PC / Nintendo Switch / PS4 / Xbox One",
        "desarrollador": "Team Cherry",
        "fecha_lanzamiento": date(2017, 2, 24),
    },
    {
        "titulo": "God of War",
        "descripcion": "Acompaña a Kratos y Atreus en un viaje por tierras nórdicas.",
        "genero": "Acción / Aventura",
        "plataforma": "PS4 / PC",
        "desarrollador": "Santa Monica Studio",
        "fecha_lanzamiento": date(2018, 4, 20),
    },
    {
        "titulo": "The Witcher 3: Wild Hunt",
        "descripcion": "Busca a Ciri en una extensa aventura de rol y fantasía.",
        "genero": "RPG",
        "plataforma": "PC / PS4 / Xbox One / Nintendo Switch",
        "desarrollador": "CD Projekt Red",
        "fecha_lanzamiento": date(2015, 5, 19),
    },
    {
        "titulo": "Animal Crossing: New Horizons",
        "descripcion": "Diseña una isla y comparte una vida tranquila con sus vecinos.",
        "genero": "Simulación de vida",
        "plataforma": "Nintendo Switch",
        "desarrollador": "Nintendo EPD",
        "fecha_lanzamiento": date(2020, 3, 20),
    },
    {
        "titulo": "Forza Horizon 5",
        "descripcion": "Compite en carreras de mundo abierto ambientadas en México.",
        "genero": "Carreras",
        "plataforma": "Xbox Series / Xbox One / PC",
        "desarrollador": "Playground Games",
        "fecha_lanzamiento": date(2021, 11, 9),
    },
]

PALETA = [
    (25, 55, 75),
    (104, 49, 54),
    (77, 50, 88),
    (43, 91, 77),
    (74, 94, 55),
    (135, 57, 48),
    (48, 77, 122),
    (43, 91, 107),
    (116, 72, 45),
    (118, 47, 53),
    (69, 74, 112),
    (70, 76, 82),
    (104, 76, 49),
    (43, 105, 94),
    (39, 90, 116),
]
FUENTE_TITULO = ImageFont.load_default(size=46)
FUENTE_DETALLE = ImageFont.load_default(size=25)


def crear_portada(juego, indice):
    color = PALETA[indice % len(PALETA)]
    acento = tuple(min(componente + 70, 255) for componente in color)
    imagen = Image.new("RGB", (900, 600), (17, 24, 39))
    dibujo = ImageDraw.Draw(imagen)

    dibujo.rectangle((0, 0, 900, 18), fill=acento)
    dibujo.ellipse((530, 35, 930, 435), outline=acento, width=12)
    dibujo.ellipse((610, 115, 850, 355), fill=color)
    dibujo.ellipse((675, 180, 785, 290), fill=acento)
    dibujo.polygon([(480, 600), (760, 350), (900, 475), (900, 600)], fill=color)
    dibujo.rounded_rectangle((40, 45, 490, 555), radius=20, fill=(25, 34, 52))

    palabras = juego["titulo"].split()
    lineas = []
    linea = ""
    for palabra in palabras:
        candidata = f"{linea} {palabra}".strip()
        if dibujo.textbbox((0, 0), candidata, font=FUENTE_TITULO)[2] > 390 and linea:
            lineas.append(linea)
            linea = palabra
        else:
            linea = candidata
    if linea:
        lineas.append(linea)

    y = 160
    for texto in lineas:
        dibujo.text((75, y), texto, fill=(248, 250, 252), font=FUENTE_TITULO)
        y += 60

    dibujo.text((75, 90), "GEEKINFO / VIDEOJUEGOS", fill=acento, font=FUENTE_DETALLE)
    dibujo.text((75, 475), juego["genero"], fill=(203, 213, 225), font=FUENTE_DETALLE)
    dibujo.text((75, 510), juego["plataforma"], fill=(174, 187, 208), font=FUENTE_DETALLE)

    contenido = BytesIO()
    imagen.save(contenido, format="JPEG", quality=88)
    return ContentFile(contenido.getvalue())


class Command(BaseCommand):
    help = "Carga 15 videojuegos de ejemplo con portadas locales originales."

    def handle(self, *args, **options):
        nuevos = 0
        portadas = 0

        for indice, datos in enumerate(JUEGOS):
            videojuego, creado = Videojuego.objects.get_or_create(
                titulo=datos["titulo"],
                defaults=datos,
            )
            nuevos += int(creado)

            if not videojuego.imagen:
                videojuego.imagen.save(
                    f"{slugify(videojuego.titulo)}.jpg",
                    crear_portada(datos, indice),
                    save=True,
                )
                portadas += 1

        self.stdout.write(
            self.style.SUCCESS(
                f"Carga lista: {nuevos} videojuegos nuevos, "
                f"{portadas} portadas creadas. "
                f"Total en SQLite: {Videojuego.objects.count()}."
            )
        )
