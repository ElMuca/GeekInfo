from django.urls import path
from rest_framework.routers import DefaultRouter

from . import views


router = DefaultRouter()
router.register("videojuegos", views.VideojuegoViewSet, basename="videojuego")

urlpatterns = [
    path("prueba/", views.prueba, name="prueba"),
    path("catalogo/", views.VideojuegoCatalogoView.as_view(), name="catalogo"),
    *router.urls,
]
