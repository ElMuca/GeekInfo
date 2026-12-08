# GeekInfo

Catálogo de videojuegos creado con React y Vite. La interfaz consulta la API de
Django en `http://localhost:8000/api/`. La lista pública usa `/api/catalogo/`;
las operaciones de gestión usan `/api/videojuegos/` y requieren iniciar sesión
con un usuario Django mediante JWT.

Desde la raíz del proyecto, prepara y ejecuta el backend:

```powershell
python -m pip install -r requirements.txt
cd backend
python manage.py migrate
python manage.py cargar_videojuegos
python manage.py createsuperuser
python manage.py runserver localhost:8000
```

En otra terminal, desde la carpeta `frontend`, instala las dependencias y
ejecuta React:

```powershell
npm install
npm run dev -- --host localhost --port 5173
```
