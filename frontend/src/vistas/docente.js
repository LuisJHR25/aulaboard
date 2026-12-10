// Panel del docente: anuncios, publicación y estudiantes por sección.
import { listarInscripciones, listarSecciones } from '../api.js'
import { montarAnuncios } from './anuncios.js'
import {
  desplazarA,
  esc,
  fecha,
  limpiarMensaje,
  mensaje,
} from '../ui.js'

// Pinta una tabla de estudiantes por cada sección del docente.
function pintarSecciones(contenedor, secciones, inscripciones) {
  if (!contenedor) return
  if (!secciones.length) {
    contenedor.innerHTML = `
      <p class="texto-ayuda">
        Todavía no tienes secciones asignadas. Pide a coordinación que te
        asigne una sección.
      </p>`
    return
  }

  const porSeccion = new Map()
  inscripciones.forEach((inscripcion) => {
    const actuales = porSeccion.get(inscripcion.seccion) || []
    actuales.push(inscripcion)
    porSeccion.set(inscripcion.seccion, actuales)
  })

  contenedor.innerHTML = secciones
    .map((seccion) => {
      const estudiantes = porSeccion.get(seccion.id) || []
      const filas = estudiantes.length
        ? estudiantes
            .map(
              (inscripcion) => `<tr>
                <td>${esc(inscripcion.estudiante_nombre)}</td>
                <td>${fecha(inscripcion.fecha_inscripcion)}</td>
              </tr>`,
            )
            .join('')
        : `<tr>
            <td colspan="2" class="texto-ayuda">
              Aún no hay estudiantes inscritos en esta sección.
            </td>
          </tr>`
      return `<article class="vista-previa">
        <div class="vista-previa-cabecera">
          <div class="cabecera-asignatura">
            <h3 class="nombre-materia">${esc(seccion.materia_nombre)}</h3>
            <span class="codigo-seccion">${esc(seccion.codigo)}</span>
          </div>
          <span class="etiqueta">${esc(seccion.periodo_nombre)}</span>
        </div>
        <div class="tabla-scroll">
          <table class="tabla-panel">
            <thead>
              <tr>
                <th>Estudiante</th>
                <th>Fecha de inscripción</th>
              </tr>
            </thead>
            <tbody>${filas}</tbody>
          </table>
        </div>
      </article>`
    })
    .join('')
}

// Vista principal del docente autenticado.
export async function vistaDocente({ app, usuario }) {
  limpiarMensaje()

  app.innerHTML = `
    <section class="hero">
      <h1>Hola, ${esc(usuario.nombre)}</h1>
      <p>
        Revisa los anuncios de tus secciones, publica avisos y consulta los
        estudiantes inscritos en cada una.
      </p>
      <div class="acciones">
        <button class="boton boton-secundario" type="button"
          id="recargar-docente">Actualizar panel</button>
      </div>
    </section>

    <div class="pila">
      <section class="panel-bloque">
        <div class="panel-bloque-cabecera">
          <h2>Anuncios</h2>
          <div class="acciones-panel">
            <button class="boton boton-secundario boton-mini" type="button"
              id="ir-publicar">Publicar anuncio</button>
          </div>
        </div>
        <div id="lista-anuncios" class="rejilla">
          <p class="texto-ayuda">Cargando anuncios…</p>
        </div>
      </section>

      <section class="panel-bloque" id="bloque-publicar">
        <h2>Publicar anuncio</h2>
        <p class="texto-ayuda">Cargando formulario…</p>
      </section>

      <section class="panel-bloque">
        <div class="panel-bloque-cabecera">
          <h2>Mis secciones</h2>
        </div>
        <div id="mis-secciones">
          <p class="texto-ayuda">Cargando secciones…</p>
        </div>
      </section>
    </div>`

  const contenedorSecciones = document.querySelector('#mis-secciones')

  async function cargarSecciones() {
    try {
      const [todasLasSecciones, inscripciones] = await Promise.all([
        listarSecciones(),
        listarInscripciones(),
      ])
      const propias = todasLasSecciones.filter(
        (seccion) => seccion.docente === usuario.id,
      )
      pintarSecciones(contenedorSecciones, propias, inscripciones)
    } catch (error) {
      contenedorSecciones.innerHTML = `
        <p class="mensaje error">${esc(error.message)}</p>`
    }
  }

  async function cargarAnunciosYFormulario() {
    await montarAnuncios({
      usuario,
      contenedorLista: document.querySelector('#lista-anuncios'),
      contenedorPublicar: document.querySelector('#bloque-publicar'),
    })
    const boton = document.querySelector('#ir-publicar')
    const hayFormulario = document.querySelector('#titulo')
    boton.hidden = !hayFormulario
  }

  async function recargar() {
    await Promise.all([cargarSecciones(), cargarAnunciosYFormulario()])
  }

  document
    .querySelector('#recargar-docente')
    .addEventListener('click', recargar)
  document.querySelector('#ir-publicar').addEventListener('click', () => {
    desplazarA('#bloque-publicar', '#titulo')
  })

  await recargar()
}
