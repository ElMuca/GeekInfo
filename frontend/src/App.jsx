import { useEffect, useState } from 'react'
import './App.css'

function App() {
  const [mensajeBackend, setMensajeBackend] = useState('')
  const [errorConexion, setErrorConexion] = useState('')

  useEffect(() => {
    fetch('http://127.0.0.1:8000/api/prueba/')
      .then((respuesta) => {
        if (!respuesta.ok) {
          throw new Error('El servidor respondió con un error.')
        }

        return respuesta.json()
      })
      .then((datos) => setMensajeBackend(datos.mensaje))
      .catch(() => {
        setErrorConexion(
          'No se pudo conectar con Django. Comprueba que el servidor esté en ejecución.',
        )
      })
  }, [])

  return (
    <div className="pagina">
      <header className="barra-navegacion">
        <a className="marca" href="#inicio">
          GeekStore
        </a>
        <nav aria-label="Navegación principal">
          <a href="#inicio">Inicio</a>
          <a href="#catalogo">Catálogo</a>
        </nav>
      </header>

      <main>
        <section className="presentacion" id="inicio">
          <p className="etiqueta">CATÁLOGO DE VIDEOJUEGOS</p>
          <h1>GeekStore</h1>
          <p className="subtitulo">
            Explora videojuegos y descubre dónde jugarlos.
          </p>
        </section>

        <section className="catalogo" id="catalogo">
          <div>
            <p className="etiqueta">DESCUBRE TU PRÓXIMA AVENTURA</p>
            <h2>Catálogo de videojuegos</h2>
            <p className="texto-secundario">
              Aquí aparecerán las tarjetas de videojuegos.
            </p>
          </div>

          <div className="estado-api" aria-live="polite">
            <span className="indicador" aria-hidden="true" />
            <div>
              <p className="titulo-estado">Conexión con el backend</p>
              <p className={errorConexion ? 'mensaje error' : 'mensaje'}>
                {errorConexion || mensajeBackend || 'Conectando con Django...'}
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}

export default App
