// Panel del estudiante: anuncios, inscripciones y secciones disponibles.
import {
  crearInscripcion,
  eliminarInscripcion,
  listarInscripciones,
  listarPeriodos,
  listarSecciones,
} from '../api.js'
import { cargarAnuncios } from './anuncios.js'
import {
  confirmar,
  esc,
  fecha,
  limpiarMensaje,
  mensaje,
} from '../ui.js'

// Pinta las secciones a las que el estudiante ya está inscrito.
function pintarMisSecciones(contenedor, inscripciones, secciones) {
  if (!contenedor) return
  if (!inscripciones.length) {
    contenedor.innerHTML =
      '<p class="texto-ayuda">Todavía no estás inscrito en ninguna sección.</p>'
    return
  }

  contenedor.innerHTML = inscripciones
    .map((inscripcion) => {
      const seccion = secciones.find(
        (item) => item.id === inscripcion.seccion,
      )
      const docente = seccion?.docente_nombre || 'Sin docente asignado'
      return `<article class="tarjeta">
        <div class="cabecera-asignatura">
          <h3 class="nombre-materia">${esc(inscripcion.materia_nombre)}</h3>
          <span class="codigo-seccion">${esc(inscripcion.seccion_codigo)}</span>
        </div>
        <p class="periodo-asignatura">${esc(inscripcion.periodo_nombre)}</p>
        <p class="docente-linea">
          <span class="docente-etiqueta">Docente</span>
          ${esc(docente)}
        </p>
        <span class="vista-previa-meta">Inscrito el ${fecha(inscripcion.fecha_inscripcion)}</span>
        <button class="boton boton-secundario boton-mini" type="button"
          data-retirar="${inscripcion.id}">Retirar</button>
      </article>`
    })
    .join('')
}

// Pinta las secciones del período activo en las que aún no está inscrito.
function pintarDisponibles(contenedor, inscripciones, secciones, periodos) {
  if (!contenedor) return
  const idsActivos = new Set(
    periodos.filter((periodo) => periodo.activo).map((periodo) => periodo.id),
  )
  if (!idsActivos.size) {
    contenedor.innerHTML = `
      <p class="texto-ayuda">
        No hay un período académico activo. Pide a coordinación que active el
        período correspondiente para poder inscribirte.
      </p>`
    return
  }

  const inscritas = new Set(
    inscripciones.map((inscripcion) => inscripcion.seccion),
  )
  const disponibles = secciones.filter(
    (seccion) =>
      idsActivos.has(seccion.periodo) && !inscritas.has(seccion.id),
  )

  if (!disponibles.length) {
    contenedor.innerHTML =
      '<p class="texto-ayuda">No quedan secciones disponibles para inscribirte.</p>'
    return
  }

  contenedor.innerHTML = disponibles
    .map(
      (seccion) => `<article class="tarjeta">
        <div class="cabecera-asignatura">
          <h3 class="nombre-materia">${esc(seccion.materia_nombre)}</h3>
          <span class="codigo-seccion">${esc(seccion.codigo)}</span>
        </div>
        <p class="periodo-asignatura">${esc(seccion.periodo_nombre)}</p>
        <p class="docente-linea">
          <span class="docente-etiqueta">Docente</span>
          ${esc(seccion.docente_nombre || 'Sin docente asignado')}
        </p>
        <button class="boton boton-mini" type="button"
          data-inscribir="${seccion.id}">Inscribirme</button>
      </article>`,
    )
    .join('')
}

// Vista principal del estudiante autenticado.
export async function vistaEstudiante({ app, usuario }) {
  limpiarMensaje()
  let inscripciones = []
  let secciones = []
  let periodos = []

  app.innerHTML = `
    <section class="hero">
      <h1>Hola, ${esc(usuario.nombre)}</h1>
      <p>
        Consulta los anuncios de tus secciones, revisa tus inscripciones y
        únete a las secciones disponibles del período activo.
      </p>
      <div class="acciones">
        <button class="boton boton-secundario" type="button"
          id="recargar-estudiante">Actualizar panel</button>
      </div>
    </section>

    <div class="pila">
      <section class="panel-bloque">
        <div class="panel-bloque-cabecera">
          <h2>Anuncios</h2>
          <span class="etiqueta">${esc(usuario.rol_display)}</span>
        </div>
        <div id="lista-anuncios" class="rejilla">
          <p class="texto-ayuda">Cargando anuncios…</p>
        </div>
      </section>

      <section class="panel-bloque">
        <div class="panel-bloque-cabecera">
          <h2>Mis secciones</h2>
        </div>
        <div id="mis-secciones" class="rejilla rejilla-secciones">
          <p class="texto-ayuda">Cargando secciones…</p>
        </div>
      </section>

      <section class="panel-bloque">
        <div class="panel-bloque-cabecera">
          <h2>Secciones disponibles</h2>
        </div>
        <p class="texto-ayuda">
          Solo se muestran las secciones del período académico activo.
        </p>
        <div id="secciones-disponibles" class="rejilla rejilla-secciones">
          <p class="texto-ayuda">Cargando secciones…</p>
        </div>
      </section>
    </div>`

  const contenedorMis = document.querySelector('#mis-secciones')
  const contenedorDisponibles = document.querySelector(
    '#secciones-disponibles',
  )

  async function recargar() {
    try {
      const [datosInscripciones, datosSecciones, datosPeriodos] =
        await Promise.all([
          listarInscripciones(),
          listarSecciones(),
          listarPeriodos(),
        ])
      inscripciones = datosInscripciones
      secciones = datosSecciones
      periodos = datosPeriodos
      pintarMisSecciones(contenedorMis, inscripciones, secciones)
      pintarDisponibles(
        contenedorDisponibles,
        inscripciones,
        secciones,
        periodos,
      )
      await cargarAnuncios(document.querySelector('#lista-anuncios'))
    } catch (error) {
      mensaje(error.message, 'error')
    }
  }

  document
    .querySelector('#recargar-estudiante')
    .addEventListener('click', recargar)

  contenedorMis.addEventListener('click', async (evento) => {
    const boton = evento.target.closest('[data-retirar]')
    if (!boton) return
    if (
      !confirmar(
        '¿Seguro que quieres retirar esta inscripción? Dejarás de ver los anuncios de la sección.',
      )
    ) {
      return
    }
    boton.disabled = true
    try {
      await eliminarInscripcion(boton.dataset.retirar)
      mensaje('Inscripción retirada correctamente.', 'success')
      await recargar()
    } catch (error) {
      mensaje(error.message, 'error')
      boton.disabled = false
    }
  })

  contenedorDisponibles.addEventListener('click', async (evento) => {
    const boton = evento.target.closest('[data-inscribir]')
    if (!boton) return
    boton.disabled = true
    try {
      await crearInscripcion({
        estudiante: usuario.id,
        seccion: Number(boton.dataset.inscribir),
      })
      mensaje('Inscripción realizada correctamente.', 'success')
      await recargar()
    } catch (error) {
      mensaje(error.message, 'error')
      boton.disabled = false
    }
  })

  await recargar()
}
