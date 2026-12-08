import { useEffect, useRef, useState } from 'react'
import './App.css'

const API_URL = 'http://localhost:8000/api'

async function leerRespuesta(respuesta) {
  const datos = respuesta.status === 204 ? null : await respuesta.json()

  if (!respuesta.ok) {
    const detalle =
      datos?.detail ||
      Object.entries(datos || {})
        .map(([campo, mensajes]) => {
          const texto = Array.isArray(mensajes) ? mensajes.join(' ') : mensajes
          return `${campo}: ${texto}`
        })
        .join(' ')
    throw new Error(detalle || 'No se pudo completar la operación.')
  }

  return datos
}

const formularioVacio = {
  titulo: '',
  descripcion: '',
  genero: '',
  plataforma: '',
  desarrollador: '',
  fecha_lanzamiento: '',
  imagen: null,
}

function App() {
  const [videojuegos, setVideojuegos] = useState([])
  const [cargando, setCargando] = useState(true)
  const [errorCatalogo, setErrorCatalogo] = useState('')
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [errorConexion, setErrorConexion] = useState('')
  const [token, setToken] = useState(
    () => window.sessionStorage.getItem('accessToken') || '',
  )
  const [credenciales, setCredenciales] = useState({
    username: '',
    password: '',
  })
  const [formulario, setFormulario] = useState(formularioVacio)
  const [videojuegoEditando, setVideojuegoEditando] = useState(null)
  const referenciaImagen = useRef(null)

  async function cargarVideojuegos() {
    setCargando(true)
    setErrorCatalogo('')

    try {
      const respuesta = await fetch(`${API_URL}/catalogo/`)
      setVideojuegos(await leerRespuesta(respuesta))
    } catch (errorCarga) {
      setErrorCatalogo(errorCarga.message)
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    cargarVideojuegos()

    fetch(`${API_URL}/prueba/`)
      .then(leerRespuesta)
      .catch(() => {
        setErrorConexion(
          'No se pudo conectar con Django. Comprueba que el servidor esté en ejecución.',
        )
      })
  }, [])

  function limpiarFormulario() {
    setFormulario(formularioVacio)
    setVideojuegoEditando(null)
    if (referenciaImagen.current) {
      referenciaImagen.current.value = ''
    }
  }

  async function iniciarSesion(evento) {
    evento.preventDefault()
    setError('')

    try {
      const respuesta = await fetch(`${API_URL}/token/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(credenciales),
      })
      const datos = await leerRespuesta(respuesta)
      window.sessionStorage.setItem('accessToken', datos.access)
      setToken(datos.access)
      setCredenciales({ username: '', password: '' })
      setMensaje('Sesión iniciada. Ya puedes gestionar el catálogo.')
    } catch (errorSesion) {
      setError(errorSesion.message)
    }
  }

  function cerrarSesion() {
    window.sessionStorage.removeItem('accessToken')
    setToken('')
    limpiarFormulario()
    setMensaje('Sesión cerrada.')
  }

  function editarVideojuego(videojuego) {
    setVideojuegoEditando(videojuego)
    setFormulario({
      titulo: videojuego.titulo,
      descripcion: videojuego.descripcion,
      genero: videojuego.genero,
      plataforma: videojuego.plataforma,
      desarrollador: videojuego.desarrollador,
      fecha_lanzamiento: videojuego.fecha_lanzamiento,
      imagen: null,
    })
    setError('')
    setMensaje('')
    if (referenciaImagen.current) {
      referenciaImagen.current.value = ''
    }
    document.getElementById('gestionar')?.scrollIntoView({ behavior: 'smooth' })
  }

  async function guardarVideojuego(evento) {
    evento.preventDefault()
    setError('')
    setMensaje('')

    const datos = new FormData()
    Object.entries(formulario).forEach(([campo, valor]) => {
      if (valor !== null) {
        datos.append(campo, valor)
      }
    })

    const url = videojuegoEditando
      ? `${API_URL}/videojuegos/${videojuegoEditando.id}/`
      : `${API_URL}/videojuegos/`

    try {
      const respuesta = await fetch(url, {
        method: videojuegoEditando ? 'PATCH' : 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: datos,
      })
      await leerRespuesta(respuesta)
      setMensaje(
        videojuegoEditando
          ? 'Videojuego actualizado correctamente.'
          : 'Videojuego agregado correctamente.',
      )
      limpiarFormulario()
      await cargarVideojuegos()
    } catch (errorGuardado) {
      setError(errorGuardado.message)
    }
  }

  async function eliminarVideojuego(videojuego) {
    const confirmar = window.confirm(
      `¿Seguro que quieres eliminar "${videojuego.titulo}"?`,
    )
    if (!confirmar) {
      return
    }

    setError('')
    setMensaje('')

    try {
      const respuesta = await fetch(
        `${API_URL}/videojuegos/${videojuego.id}/`,
        {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        },
      )
      await leerRespuesta(respuesta)
      setMensaje('Videojuego eliminado correctamente.')
      if (videojuegoEditando?.id === videojuego.id) {
        limpiarFormulario()
      }
      await cargarVideojuegos()
    } catch (errorEliminacion) {
      setError(errorEliminacion.message)
    }
  }

  return (
    <div className="pagina">
      <header className="barra-navegacion">
        <div className="ancho-pagina contenido-navegacion">
          <a className="marca" href="#inicio">
            Geek<span>Info</span>
          </a>
          <nav aria-label="Navegación principal">
            <a href="#catalogo">Catálogo</a>
            <a className="enlace-gestion" href="#gestionar">Administración</a>
          </nav>
        </div>
      </header>

      <main>
        <section className="ancho-pagina presentacion" id="inicio">
          <h1>Descubre tu próximo juego</h1>
          <p className="subtitulo">
            Explora videojuegos y descubre dónde jugarlos.
          </p>
        </section>

        <section className="ancho-pagina catalogo" id="catalogo">
          <div className="encabezado-catalogo">
            <h2>Catálogo de videojuegos</h2>
            {!cargando && !errorCatalogo && (
              <p className="texto-secundario">
                {videojuegos.length}{' '}
                {videojuegos.length === 1 ? 'videojuego' : 'videojuegos'}
              </p>
            )}
          </div>

          {(errorConexion || errorCatalogo) && (
            <p className="aviso error" role="alert">{errorConexion || errorCatalogo}</p>
          )}

          {cargando ? (
            <p className="texto-secundario">Cargando videojuegos...</p>
          ) : videojuegos.length === 0 ? (
            !errorCatalogo && (
              <p className="texto-secundario">
                Todavía no hay videojuegos registrados.
              </p>
            )
          ) : (
            <div className="videojuegos-grid">
              {videojuegos.map((videojuego) => (
                <article className="tarjeta-videojuego" key={videojuego.id}>
                  {videojuego.imagen ? (
                    <img
                      className="imagen-videojuego"
                      src={videojuego.imagen}
                      alt={`Portada de ${videojuego.titulo}`}
                    />
                  ) : (
                    <div className="imagen-vacia">Sin imagen</div>
                  )}
                  <div className="contenido-tarjeta">
                    <p className="etiqueta">{videojuego.genero}</p>
                    <h3>{videojuego.titulo}</h3>
                    <p className="descripcion-videojuego">{videojuego.descripcion}</p>
                    <dl className="detalles-videojuego">
                      <div>
                        <dt>Plataforma</dt>
                        <dd>{videojuego.plataforma}</dd>
                      </div>
                      <div>
                        <dt>Desarrollador</dt>
                        <dd>{videojuego.desarrollador}</dd>
                      </div>
                      <div>
                        <dt>Lanzamiento</dt>
                        <dd>{videojuego.fecha_lanzamiento}</dd>
                      </div>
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
            {!token && (
              <p className="texto-secundario">
                Inicia sesión para agregar, editar o eliminar videojuegos.
              </p>
            )}
          </div>

          {error && <p className="aviso error" role="alert">{error}</p>}
          {mensaje && <p className="aviso exito" role="status">{mensaje}</p>}

          {!token ? (
            <form className="formulario formulario-acceso" onSubmit={iniciarSesion}>
              <h3>Iniciar sesión</h3>
              <label>
                Usuario
                <input
                  autoComplete="username"
                  onChange={(evento) =>
                    setCredenciales({
                      ...credenciales,
                      username: evento.target.value,
                    })
                  }
                  required
                  value={credenciales.username}
                />
              </label>
              <label>
                Contraseña
                <input
                  autoComplete="current-password"
                  onChange={(evento) =>
                    setCredenciales({
                      ...credenciales,
                      password: evento.target.value,
                    })
                  }
                  required
                  type="password"
                  value={credenciales.password}
                />
              </label>
              <button className="boton-principal" type="submit">
                Iniciar sesión
              </button>
            </form>
          ) : (
            <div className="panel-gestion">
              <div className="sesion-activa">
                <p>Sesión iniciada para gestionar el catálogo.</p>
                <button
                  className="boton-secundario"
                  onClick={cerrarSesion}
                  type="button"
                >
                  Cerrar sesión
                </button>
              </div>
              <form className="formulario" onSubmit={guardarVideojuego}>
                <h3>
                  {videojuegoEditando
                    ? 'Editar videojuego'
                    : 'Agregar videojuego'}
                </h3>
                <div className="campos-formulario">
                  <label>
                    Título
                    <input
                      onChange={(evento) =>
                        setFormulario({
                          ...formulario,
                          titulo: evento.target.value,
                        })
                      }
                      required
                      value={formulario.titulo}
                    />
                  </label>
                  <label>
                    Género
                    <input
                      onChange={(evento) =>
                        setFormulario({
                          ...formulario,
                          genero: evento.target.value,
                        })
                      }
                      required
                      value={formulario.genero}
                    />
                  </label>
                  <label>
                    Plataforma
                    <input
                      onChange={(evento) =>
                        setFormulario({
                          ...formulario,
                          plataforma: evento.target.value,
                        })
                      }
                      required
                      value={formulario.plataforma}
                    />
                  </label>
                  <label>
                    Desarrollador
                    <input
                      onChange={(evento) =>
                        setFormulario({
                          ...formulario,
                          desarrollador: evento.target.value,
                        })
                      }
                      required
                      value={formulario.desarrollador}
                    />
                  </label>
                  <label>
                    Fecha de lanzamiento
                    <input
                      onChange={(evento) =>
                        setFormulario({
                          ...formulario,
                          fecha_lanzamiento: evento.target.value,
                        })
                      }
                      required
                      type="date"
                      value={formulario.fecha_lanzamiento}
                    />
                  </label>
                  <label className="campo-completo">
                    Descripción
                    <textarea
                      onChange={(evento) =>
                        setFormulario({
                          ...formulario,
                          descripcion: evento.target.value,
                        })
                      }
                      required
                      rows="4"
                      value={formulario.descripcion}
                    />
                  </label>
                  <label className="campo-completo">
                    Imagen {videojuegoEditando && '(opcional al editar)'}
                    <input
                      accept="image/*"
                      onChange={(evento) =>
                        setFormulario({
                          ...formulario,
                          imagen: evento.target.files[0] || null,
                        })
                      }
                      ref={referenciaImagen}
                      required={!videojuegoEditando}
                      type="file"
                    />
                  </label>
                </div>
                <div className="acciones-formulario">
                  <button className="boton-principal" type="submit">
                    {videojuegoEditando ? 'Guardar cambios' : 'Agregar videojuego'}
                  </button>
                  {videojuegoEditando && (
                    <button
                      className="boton-secundario"
                      onClick={limpiarFormulario}
                      type="button"
                    >
                      Cancelar edición
                    </button>
                  )}
                </div>
              </form>
              {videojuegos.length > 0 && (
                <div className="lista-gestion">
                  <h3>Videojuegos registrados</h3>
                  <ul>
                    {videojuegos.map((videojuego) => (
                      <li key={videojuego.id}>
                        <span>{videojuego.titulo}</span>
                        <div className="acciones-gestion">
                          <button
                            aria-label={`Editar ${videojuego.titulo}`}
                            className="boton-secundario"
                            onClick={() => editarVideojuego(videojuego)}
                            type="button"
                          >
                            Editar
                          </button>
                          <button
                            aria-label={`Eliminar ${videojuego.titulo}`}
                            className="boton-peligro"
                            onClick={() => eliminarVideojuego(videojuego)}
                            type="button"
                          >
                            Eliminar
                          </button>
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

export default App
