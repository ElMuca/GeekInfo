from django.http import JsonResponse


def prueba(request):
    return JsonResponse({"mensaje": "Conexión con GeekStore exitosa."})
