import { useEffect, useRef, useState } from 'react'
import './App.css'

const API_URL = 'http://localhost:8000/api'
const camposPrincipales = [
  ['titulo', 'Título'],
  ['genero', 'Género'],
]
const detallesVideojuego = [
  ['plataforma', 'Plataforma'],
  ['desarrollador', 'Desarrollador'],
  ['fecha_lanzamiento', 'Lanzamiento', 'date'],
]


/* ---------Función solicitar()-------------------------------------------------------------------------------------------- */
async function solicitar(ruta, opciones) {
  const respuesta = await fetch(API_URL + ruta, opciones).catch(() => {
    throw new Error('No se pudo conectar con Django. Comprueba que el servidor esté en ejecución.')
  })
  if (respuesta.ok) return respuesta.status === 204 ? null : respuesta.json()

  const datos = await respuesta.json().catch(() => null)
  const errores = Object.entries(datos ?? {})
    .map(([campo, mensajes]) => `${campo}: ${[mensajes].flat().join(' ')}`)
    .join(' ')
  throw new Error(datos?.detail || errores || 'No se pudo completar la operación.')
}


/* -------Componente reutilizable Campo---------------------------------------------------------------------------------------------- */
function Campo({ etiqueta, ...atributos }) {
  return <label>{etiqueta}<input {...atributos} required /></label>
}



/* ----Estados------------------------------------------------------------------------------------------------- */
export default function App() {
  const [catalogo, setCatalogo] = useState({ videojuegos: [], cargando: true })
  const [aviso, setAviso] = useState(null)
  const [token, setToken] = useState(() => sessionStorage.getItem('accessToken') || '')
  const [formulario, setFormulario] = useState({})
  const entradaImagen = useRef(null)
  const { videojuegos, cargando, errorCatalogo } = catalogo
  const idEditado = formulario.id



  /* ----Cargar videojuegos------------------------------------------------------------------------------------------------- */
  async function cargarVideojuegos() {
    setCatalogo(({ videojuegos }) => ({ videojuegos, cargando: true }))
    try {
      const videojuegos = await solicitar('/catalogo/')
      setCatalogo({ videojuegos, cargando: false })
    } catch (error) {
      setCatalogo(({ videojuegos }) => ({ videojuegos, cargando: false, errorCatalogo: error.message }))
    }
  }

  useEffect(() => {
    cargarVideojuegos()
  }, [])



   /* ----Inicio de sesión------------------------------------------------------------------------------------------------- */

  async function iniciarSesion(evento) {
    evento.preventDefault()
    const credenciales = Object.fromEntries(new FormData(evento.currentTarget))
    setAviso(null)
    try {
      const { access } = await solicitar('/token/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(credenciales),
      })
      sessionStorage.setItem('accessToken', access)
      setToken(access)
      setAviso({ tipo: 'exito', texto: 'Sesión iniciada. Ya puedes gestionar el catálogo.' })
    } catch (error) {
      setAviso({ tipo: 'error', texto: error.message })
    }
  }

  function cerrarSesion() {
    sessionStorage.removeItem('accessToken')
    setToken('')
    setFormulario({})
    setAviso({ tipo: 'exito', texto: 'Sesión cerrada.' })
  }

/* ----Crud------------------------------------------------------------------------------------------------- */

  function cambiarCampo({ target: { name, value } }) {
    setFormulario((campos) => ({ ...campos, [name]: value }))
  }

  function cambiarEdicion(videojuego = {}) {
    setFormulario(videojuego)
    if (entradaImagen.current) entradaImagen.current.value = ''
    if (videojuego.id) {
      setAviso(null)
      document.getElementById('gestionar')?.scrollIntoView({ behavior: 'smooth' })
    }
  }

  async function modificarCatalogo(metodo, id, mensaje, datos) {
    setAviso(null)
    try {
      await solicitar(id ? `/videojuegos/${id}/` : '/videojuegos/', {
        method: metodo,
        headers: { Authorization: `Bearer ${token}` },
        body: datos,
      })
      if (metodo !== 'DELETE' || id === idEditado) cambiarEdicion()
      setAviso({ tipo: 'exito', texto: mensaje })
      await cargarVideojuegos()
    } catch (error) {
      setAviso({ tipo: 'error', texto: error.message })
    }
  }

  function guardarVideojuego(evento) {
    evento.preventDefault()
    const datos = new FormData(evento.currentTarget)
    if (!entradaImagen.current.files.length) datos.delete('imagen')

    const metodo = idEditado ? 'PATCH' : 'POST'
    const mensaje = idEditado ? 'Videojuego actualizado correctamente.' : 'Videojuego agregado correctamente.'
    modificarCatalogo(metodo, idEditado, mensaje, datos)
  }

  function eliminarVideojuego({ id, titulo }) {
    if (window.confirm(`¿Seguro que quieres eliminar "${titulo}"?`)) {
      modificarCatalogo('DELETE', id, 'Videojuego eliminado correctamente.')
    }
  }

  return (
    <div className="pagina">
      <header className="barra-navegacion">
        <div className="ancho-pagina contenido-navegacion">
          <a className="marca" href="#inicio">Geek<span>Info</span></a>
          <nav aria-label="Navegación principal">
            <a href="#catalogo">Catálogo</a>
            <a className="enlace-gestion" href="#gestionar">Administración</a>
          </nav>
        </div>
      </header>

      <main>
        <section className="ancho-pagina presentacion" id="inicio">
          <h1>Descubre tu próximo juego</h1>
          <p className="subtitulo">Explora videojuegos y descubre dónde jugarlos.</p>
        </section>

        <section className="ancho-pagina catalogo" id="catalogo">
          <div className="encabezado-catalogo">
            <h2>Catálogo de videojuegos</h2>
            {!cargando && !errorCatalogo && (
              <p className="texto-secundario">
                {videojuegos.length} {videojuegos.length === 1 ? 'videojuego' : 'videojuegos'}
              </p>
            )}
          </div>
          {errorCatalogo && <p className="aviso error" role="alert">{errorCatalogo}</p>}
          {cargando && <p className="texto-secundario">Cargando videojuegos...</p>}
          {!cargando && !errorCatalogo && videojuegos.length === 0 && (
            <p className="texto-secundario">Todavía no hay videojuegos registrados.</p>
          )}
          {!cargando && videojuegos.length > 0 && (
            <div className="videojuegos-grid">
              {videojuegos.map((juego) => (
                <article className="tarjeta-videojuego" key={juego.id}>
                  {juego.imagen ? (
                    <img className="imagen-videojuego" src={juego.imagen} alt={`Portada de ${juego.titulo}`} />
                  ) : <div className="imagen-vacia">Sin imagen</div>}
                  <div className="contenido-tarjeta">
                    <p className="etiqueta">{juego.genero}</p>
                    <h3>{juego.titulo}</h3>
                    <p className="descripcion-videojuego">{juego.descripcion}</p>
                    <dl className="detalles-videojuego">
                      {detallesVideojuego.map(([campo, etiqueta]) => (
                        <div key={campo}>
                          <dt>{etiqueta}</dt>
                          <dd>{juego[campo]}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="ancho-pagina gestion" id="gestionar">
          <div className="encabezado-seccion">
            <h2>Administración del catálogo</h2>
            {!token && <p className="texto-secundario">Inicia sesión para agregar, editar o eliminar videojuegos.</p>}
          </div>
          {aviso && (
            <p className={`aviso ${aviso.tipo}`} role={aviso.tipo === 'error' ? 'alert' : 'status'}>{aviso.texto}</p>
          )}
          {!token ? (
            <form className="formulario formulario-acceso" onSubmit={iniciarSesion}>
              <h3>Iniciar sesión</h3>
              <Campo etiqueta="Usuario" name="username" autoComplete="username" />
              <Campo etiqueta="Contraseña" name="password" type="password" autoComplete="current-password" />
              <button className="boton-principal" type="submit">Iniciar sesión</button>
            </form>
          ) : (
            <div className="panel-gestion">
              <div className="sesion-activa">
                <p>Sesión iniciada para gestionar el catálogo.</p>
                <button className="boton-secundario" onClick={cerrarSesion} type="button">Cerrar sesión</button>
              </div>
              <form className="formulario" onSubmit={guardarVideojuego}>
                <h3>{idEditado ? 'Editar videojuego' : 'Agregar videojuego'}</h3>
                <div className="campos-formulario">
                  {[...camposPrincipales, ...detallesVideojuego].map(([campo, etiqueta, tipo = 'text']) => (
                    <Campo key={campo} name={campo} type={tipo}
                      etiqueta={tipo === 'date' ? 'Fecha de lanzamiento' : etiqueta}
                      value={formulario[campo] ?? ''} onChange={cambiarCampo} />
                  ))}
                  <label className="campo-completo">
                    Descripción
                    <textarea name="descripcion" rows="4" value={formulario.descripcion ?? ''}
                      onChange={cambiarCampo} required />
                  </label>
                  <label className="campo-completo">
                    Imagen {idEditado ? '(opcional al editar)' : ''}
                    <input name="imagen" type="file" accept="image/*" ref={entradaImagen} required={!idEditado} />
                  </label>
                </div>
                <div className="acciones-formulario">
                  <button className="boton-principal" type="submit">
                    {idEditado ? 'Guardar cambios' : 'Agregar videojuego'}
                  </button>
                  {idEditado && (
                    <button className="boton-secundario" onClick={() => cambiarEdicion()} type="button">
                      Cancelar edición
                    </button>
                  )}
                </div>
              </form>
              {videojuegos.length > 0 && (
                <div className="lista-gestion">
                  <h3>Videojuegos registrados</h3>
                  <ul>
                    {videojuegos.map((juego) => (
                      <li key={juego.id}>
                        <span>{juego.titulo}</span>
                        <div className="acciones-gestion">
                          <button aria-label={`Editar ${juego.titulo}`} className="boton-secundario"
                            onClick={() => cambiarEdicion(juego)} type="button">Editar</button>
                          <button aria-label={`Eliminar ${juego.titulo}`} className="boton-peligro"
                            onClick={() => eliminarVideojuego(juego)} type="button">Eliminar</button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </section>
      </main>
    </div>
  )
}
