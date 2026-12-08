from django.http import JsonResponse
from rest_framework import generics, mixins, viewsets
from rest_framework.permissions import AllowAny, IsAuthenticatedOrReadOnly

from .models import Videojuego
from .serializers import VideojuegoSerializer


class VideojuegoCatalogoView(mixins.ListModelMixin, generics.GenericAPIView):
    queryset = Videojuego.objects.all().order_by("titulo")
    serializer_class = VideojuegoSerializer
    permission_classes = [AllowAny]

    def get(self, request, *args, **kwargs):
        return self.list(request, *args, **kwargs)


class VideojuegoViewSet(viewsets.ModelViewSet):
    queryset = Videojuego.objects.all().order_by("titulo")
    serializer_class = VideojuegoSerializer
    permission_classes = [IsAuthenticatedOrReadOnly]


def prueba(request):
    return JsonResponse({"mensaje": "Conexión con GeekInfo exitosa."})
