// Panel de gestión académica para coordinación y administración.
import {
  actualizarAnuncio,
  actualizarInscripcion,
  actualizarMateria,
  actualizarPeriodo,
  actualizarSeccion,
  crearAnuncio,
  crearInscripcion,
  crearMateria,
  crearPeriodo,
  crearSeccion,
  eliminarAnuncio,
  eliminarInscripcion,
  eliminarMateria,
  eliminarPeriodo,
  eliminarSeccion,
  listarAnuncios,
  listarCategorias,
  listarInscripciones,
  listarMaterias,
  listarPeriodos,
  listarSecciones,
  listarUsuarios,
  obtenerEstadisticas,
} from '../api.js'
import {
  botonMini,
  campoArea,
  campoCheckbox,
  campoSelect,
  campoTexto,
  confirmar,
  desplazarA,
  esc,
  fecha,
  limpiarMensaje,
  mensaje,
  opciones,
  rejillaCampos,
} from '../ui.js'
import { pintarAnuncios } from './anuncios.js'

const PESTANAS = [
  { id: 'periodos', etiqueta: 'Períodos' },
  { id: 'materias', etiqueta: 'Materias' },
  { id: 'secciones', etiqueta: 'Secciones' },
  { id: 'inscripciones', etiqueta: 'Inscripciones' },
  { id: 'anuncios', etiqueta: 'Anuncios' },
]

function etiquetaSeccion(seccion) {
  return `${seccion.materia_nombre} ${seccion.codigo} (${seccion.periodo_nombre})`
}

function etiquetaUsuario(usuario) {
  return `${usuario.nombre} (${usuario.username})`
}

// Genera una tabla con encabezados y un mensaje cuando no hay filas.
function tabla(columnas, filas, vacio = 'No hay registros.') {
  const cuerpo =
    filas ||
    `<tr><td colspan="${columnas.length}" class="texto-ayuda">${esc(vacio)}</td></tr>`
  return `<div class="tabla-scroll">
    <table class="tabla-panel">
      <thead>
        <tr>${columnas.map((columna) => `<th>${esc(columna)}</th>`).join('')}</tr>
      </thead>
      <tbody>${cuerpo}</tbody>
    </table>
  </div>`
}

// Genera una tarjeta de estadística con su etiqueta y valor.
function metrica(etiqueta, valor, clase = '') {
  return `<article class="panel-metrica">
    <span class="panel-metrica-etiqueta">${esc(etiqueta)}</span>
    <strong class="panel-metrica-valor${clase ? ` ${clase}` : ''}">${esc(valor ?? '—')}</strong>
  </article>`
}

function accionesFormulario(editando, recurso, textoCrear) {
  return `<div class="acciones">
    <button class="boton" type="submit">
      ${editando ? 'Guardar cambios' : esc(textoCrear)}
    </button>
    ${
      editando
        ? `<button class="boton boton-secundario" type="button"
            data-cancelar="${esc(recurso)}">Cancelar</button>`
        : ''
    }
  </div>`
}

function conectarAcciones(contenido, { editar, eliminar }) {
  contenido.querySelectorAll('[data-accion="editar"]').forEach((boton) => {
    boton.addEventListener('click', () => editar(Number(boton.dataset.id)))
  })
  contenido.querySelectorAll('[data-accion="eliminar"]').forEach((boton) => {
    boton.addEventListener('click', () => eliminar(Number(boton.dataset.id)))
  })
}

function conectarCancelar(form, alCancelar) {
  const boton = form.querySelector('[data-cancelar]')
  if (boton) boton.addEventListener('click', alCancelar)
}

// Vista principal del panel de gestión.
export async function vistaGestion({ app, usuario }) {
  limpiarMensaje()
  let activa = 'periodos'
  let generacion = 0
  const edicion = {
    periodos: null,
    materias: null,
    secciones: null,
    inscripciones: null,
    anuncios: null,
    estadisticas: null,
  }
  const pestanasDisponibles =
    usuario.rol === 'ADMIN'
      ? [...PESTANAS, { id: 'estadisticas', etiqueta: 'Estadísticas' }]
      : PESTANAS

  app.innerHTML = `
    <section class="hero">
      <h1>Hola, ${esc(usuario.nombre)}</h1>
      <p>
        Administra los períodos, materias, secciones, inscripciones y anuncios
        de la carrera desde un solo panel.
      </p>
      <div class="acciones">
        <button class="boton boton-secundario" type="button"
          id="recargar-gestion">Actualizar panel</button>
      </div>
    </section>

    <section class="panel-bloque panel-gestion">
      <div class="pestanas" role="tablist" aria-label="Gestión académica">
        ${pestanasDisponibles.map(
          (pestana) => `<button class="pestana" type="button" role="tab"
            id="tab-${pestana.id}" data-tab="${pestana.id}"
            aria-controls="gestion-contenido"
            aria-selected="${pestana.id === activa ? 'true' : 'false'}"
            tabindex="${pestana.id === activa ? '0' : '-1'}">
            ${esc(pestana.etiqueta)}
          </button>`,
        ).join('')}
      </div>
      <div id="gestion-contenido" role="tabpanel"
        aria-labelledby="tab-${activa}">
        <p class="texto-ayuda">Cargando gestión…</p>
      </div>
    </section>`

  const contenido = document.querySelector('#gestion-contenido')
  const pestanas = document.querySelector('.pestanas')

  function actualizarPestanas() {
    pestanas.querySelectorAll('[role="tab"]').forEach((boton) => {
      const seleccionada = boton.dataset.tab === activa
      boton.setAttribute('aria-selected', seleccionada ? 'true' : 'false')
      boton.tabIndex = seleccionada ? 0 : -1
    })
    contenido.setAttribute('aria-labelledby', `tab-${activa}`)
  }

  function activar(id) {
    if (activa === id) return
    activa = id
    edicion[id] = null
    actualizarPestanas()
    renderActiva()
  }

  pestanas.addEventListener('click', (evento) => {
    const boton = evento.target.closest('[role="tab"]')
    if (boton) activar(boton.dataset.tab)
  })

  document
    .querySelector('#recargar-gestion')
    .addEventListener('click', renderActiva)

  // ---------- Períodos ----------

  async function renderPeriodos() {
    const token = ++generacion
    contenido.innerHTML = '<p class="texto-ayuda">Cargando períodos…</p>'
    try {
      const periodos = await listarPeriodos()
      if (token !== generacion) return
      const actual = edicion.periodos
      const filas = periodos
        .map(
          (periodo) => `<tr>
            <td>${esc(periodo.nombre)}</td>
            <td>${fecha(periodo.fecha_inicio)}</td>
            <td>${fecha(periodo.fecha_fin)}</td>
            <td>${periodo.activo ? '<span class="etiqueta">Activo</span>' : '—'}</td>
            <td class="acciones-tabla">
              ${botonMini('Editar', 'editar', periodo.id)}
              ${botonMini('Eliminar', 'eliminar', periodo.id)}
            </td>
          </tr>`,
        )
        .join('')

      contenido.innerHTML = `
        <form id="form-periodo" class="formulario-panel">
          <h2>${actual ? 'Editar período' : 'Nuevo período'}</h2>
          ${campoTexto({
            nombre: 'nombre',
            etiqueta: 'Nombre',
            valor: actual?.nombre || '',
            requerido: true,
            maxlength: 100,
            placeholder: 'Ej. 2026-I',
          })}
          ${rejillaCampos(
            campoTexto({
              nombre: 'fecha_inicio',
              etiqueta: 'Fecha de inicio',
              tipo: 'date',
              valor: actual?.fecha_inicio || '',
              requerido: true,
            }),
            campoTexto({
              nombre: 'fecha_fin',
              etiqueta: 'Fecha de fin',
              tipo: 'date',
              valor: actual?.fecha_fin || '',
              requerido: true,
            }),
          )}
          ${campoCheckbox({
            nombre: 'activo',
            etiqueta: 'Período activo',
            marcado: actual?.activo || false,
          })}
          ${accionesFormulario(actual, 'periodos', 'Crear período')}
        </form>
        <h3>Períodos registrados</h3>
        ${tabla(
          ['Nombre', 'Inicio', 'Fin', 'Estado', 'Acciones'],
          filas,
          'Todavía no hay períodos registrados.',
        )}`

      const form = contenido.querySelector('#form-periodo')
      form.addEventListener('submit', async (evento) => {
        evento.preventDefault()
        const boton = form.querySelector('button[type="submit"]')
        boton.disabled = true
        const datos = {
          nombre: form.elements.nombre.value.trim(),
          fecha_inicio: form.elements.fecha_inicio.value,
          fecha_fin: form.elements.fecha_fin.value,
          activo: form.elements.activo.checked,
        }
        try {
          if (actual) {
            await actualizarPeriodo(actual.id, datos)
          } else {
            await crearPeriodo(datos)
          }
          edicion.periodos = null
          mensaje('Período guardado correctamente.', 'success')
          if (activa === 'periodos') await renderPeriodos()
        } catch (error) {
          mensaje(error.message, 'error')
          boton.disabled = false
        }
      })
      conectarCancelar(form, async () => {
        edicion.periodos = null
        await renderPeriodos()
      })
      conectarAcciones(contenido, {
        editar: async (id) => {
          edicion.periodos = periodos.find((periodo) => periodo.id === id)
          await renderPeriodos()
          desplazarA('#form-periodo', '#nombre')
        },
        eliminar: async (id) => {
          const periodo = periodos.find((item) => item.id === id)
          if (
            !confirmar(
              `¿Eliminar el período "${periodo?.nombre}"? También se eliminarán sus secciones e inscripciones.`,
            )
          ) {
            return
          }
          try {
            await eliminarPeriodo(id)
            edicion.periodos = null
            mensaje('Período eliminado correctamente.', 'success')
            if (activa === 'periodos') await renderPeriodos()
          } catch (error) {
            mensaje(error.message, 'error')
          }
        },
      })
    } catch (error) {
      if (token !== generacion) return
      contenido.innerHTML = `<p class="mensaje error">${esc(error.message)}</p>`
    }
  }

  // ---------- Materias ----------

  async function renderMaterias() {
    const token = ++generacion
    contenido.innerHTML = '<p class="texto-ayuda">Cargando materias…</p>'
    try {
      const materias = await listarMaterias()
      if (token !== generacion) return
      const actual = edicion.materias
      const filas = materias
        .map(
          (materia) => `<tr>
            <td><span class="codigo-seccion">${esc(materia.codigo)}</span></td>
            <td class="celda-materia">${esc(materia.nombre)}</td>
            <td>${esc(materia.descripcion || '—')}</td>
            <td class="acciones-tabla">
              ${botonMini('Editar', 'editar', materia.id)}
              ${botonMini('Eliminar', 'eliminar', materia.id)}
            </td>
          </tr>`,
        )
        .join('')

      contenido.innerHTML = `
        <form id="form-materia" class="formulario-panel">
          <h2>${actual ? 'Editar materia' : 'Nueva materia'}</h2>
          ${rejillaCampos(
            campoTexto({
              nombre: 'codigo',
              etiqueta: 'Código',
              valor: actual?.codigo || '',
              requerido: true,
              maxlength: 20,
              placeholder: 'Ej. INF-101',
            }),
            campoTexto({
              nombre: 'nombre',
              etiqueta: 'Nombre',
              valor: actual?.nombre || '',
              requerido: true,
              maxlength: 120,
            }),
          )}
          ${campoArea({
            nombre: 'descripcion',
            etiqueta: 'Descripción',
            valor: actual?.descripcion || '',
            filas: 3,
          })}
          ${accionesFormulario(actual, 'materias', 'Crear materia')}
        </form>
        <h3>Materias registradas</h3>
        ${tabla(
          ['Código', 'Nombre', 'Descripción', 'Acciones'],
          filas,
          'Todavía no hay materias registradas.',
        )}`

      const form = contenido.querySelector('#form-materia')
      form.addEventListener('submit', async (evento) => {
        evento.preventDefault()
        const boton = form.querySelector('button[type="submit"]')
        boton.disabled = true
        const datos = {
          codigo: form.elements.codigo.value.trim(),
          nombre: form.elements.nombre.value.trim(),
          descripcion: form.elements.descripcion.value.trim(),
        }
        try {
          if (actual) {
            await actualizarMateria(actual.id, datos)
          } else {
            await crearMateria(datos)
          }
          edicion.materias = null
          mensaje('Materia guardada correctamente.', 'success')
          if (activa === 'materias') await renderMaterias()
        } catch (error) {
          mensaje(error.message, 'error')
          boton.disabled = false
        }
      })
      conectarCancelar(form, async () => {
        edicion.materias = null
        await renderMaterias()
      })
      conectarAcciones(contenido, {
        editar: async (id) => {
          edicion.materias = materias.find((materia) => materia.id === id)
          await renderMaterias()
          desplazarA('#form-materia', '#codigo')
        },
        eliminar: async (id) => {
          const materia = materias.find((item) => item.id === id)
          if (
            !confirmar(
              `¿Eliminar la materia "${materia?.nombre}"? También se eliminarán sus secciones e inscripciones.`,
            )
          ) {
            return
          }
          try {
            await eliminarMateria(id)
            edicion.materias = null
            mensaje('Materia eliminada correctamente.', 'success')
            if (activa === 'materias') await renderMaterias()
          } catch (error) {
            mensaje(error.message, 'error')
          }
        },
      })
    } catch (error) {
      if (token !== generacion) return
      contenido.innerHTML = `<p class="mensaje error">${esc(error.message)}</p>`
    }
  }

  // ---------- Secciones ----------

  async function renderSecciones() {
    const token = ++generacion
    contenido.innerHTML = '<p class="texto-ayuda">Cargando secciones…</p>'
    try {
      const [materias, periodos, docentes, secciones] = await Promise.all([
        listarMaterias(),
        listarPeriodos(),
        listarUsuarios('DOC'),
        listarSecciones(),
      ])
      if (token !== generacion) return
      const actual = edicion.secciones
      const filas = secciones
        .map(
          (seccion) => `<tr>
            <td class="celda-materia">${esc(seccion.materia_nombre)}</td>
            <td>${esc(seccion.periodo_nombre)}</td>
            <td><span class="codigo-seccion">${esc(seccion.codigo)}</span></td>
            <td class="celda-docente">${esc(seccion.docente_nombre || 'Sin asignar')}</td>
            <td class="acciones-tabla">
              ${botonMini('Editar', 'editar', seccion.id)}
              ${botonMini('Eliminar', 'eliminar', seccion.id)}
            </td>
          </tr>`,
        )
        .join('')

      contenido.innerHTML = `
        <form id="form-seccion" class="formulario-panel">
          <h2>${actual ? 'Editar sección' : 'Nueva sección'}</h2>
          ${rejillaCampos(
            campoSelect({
              nombre: 'materia',
              etiqueta: 'Materia',
              opcionesHtml: opciones(materias, {
                etiqueta: (materia) => `${materia.codigo} - ${materia.nombre}`,
                vacio: 'Selecciona una materia',
                seleccionado: actual?.materia,
              }),
              requerido: true,
            }),
            campoSelect({
              nombre: 'periodo',
              etiqueta: 'Período',
              opcionesHtml: opciones(periodos, {
                etiqueta: 'nombre',
                vacio: 'Selecciona un período',
                seleccionado: actual?.periodo,
              }),
              requerido: true,
            }),
            campoTexto({
              nombre: 'codigo',
              etiqueta: 'Código de sección',
              valor: actual?.codigo || '',
              requerido: true,
              maxlength: 20,
              placeholder: 'Ej. 01',
            }),
            campoSelect({
              nombre: 'docente',
              etiqueta: 'Docente',
              opcionesHtml: opciones(docentes, {
                etiqueta: etiquetaUsuario,
                vacio: 'Sin docente asignado',
                seleccionado: actual?.docente,
              }),
            }),
          )}
          ${accionesFormulario(actual, 'secciones', 'Crear sección')}
        </form>
        <h3>Secciones registradas</h3>
        ${tabla(
          ['Materia', 'Período', 'Código', 'Docente', 'Acciones'],
          filas,
          'Todavía no hay secciones registradas.',
        )}`

      const form = contenido.querySelector('#form-seccion')
      form.addEventListener('submit', async (evento) => {
        evento.preventDefault()
        const boton = form.querySelector('button[type="submit"]')
        boton.disabled = true
        const datos = {
          materia: Number(form.elements.materia.value),
          periodo: Number(form.elements.periodo.value),
          codigo: form.elements.codigo.value.trim(),
          docente: form.elements.docente.value
            ? Number(form.elements.docente.value)
            : null,
        }
        try {
          if (actual) {
            await actualizarSeccion(actual.id, datos)
          } else {
            await crearSeccion(datos)
          }
          edicion.secciones = null
          mensaje('Sección guardada correctamente.', 'success')
          if (activa === 'secciones') await renderSecciones()
        } catch (error) {
          mensaje(error.message, 'error')
          boton.disabled = false
        }
      })
      conectarCancelar(form, async () => {
        edicion.secciones = null
        await renderSecciones()
      })
      conectarAcciones(contenido, {
        editar: async (id) => {
          edicion.secciones = secciones.find((seccion) => seccion.id === id)
          await renderSecciones()
          desplazarA('#form-seccion', '#materia')
        },
        eliminar: async (id) => {
          const seccion = secciones.find((item) => item.id === id)
          if (
            !confirmar(
              `¿Eliminar la sección "${seccion?.materia_nombre} ${seccion?.codigo}"? También se eliminarán sus inscripciones.`,
            )
          ) {
            return
          }
          try {
            await eliminarSeccion(id)
            edicion.secciones = null
            mensaje('Sección eliminada correctamente.', 'success')
            if (activa === 'secciones') await renderSecciones()
          } catch (error) {
            mensaje(error.message, 'error')
          }
        },
      })
    } catch (error) {
      if (token !== generacion) return
      contenido.innerHTML = `<p class="mensaje error">${esc(error.message)}</p>`
    }
  }

  // ---------- Inscripciones ----------

  async function renderInscripciones() {
    const token = ++generacion
    contenido.innerHTML = '<p class="texto-ayuda">Cargando inscripciones…</p>'
    try {
      const [estudiantes, secciones, inscripciones] = await Promise.all([
        listarUsuarios('EST'),
        listarSecciones(),
        listarInscripciones(),
      ])
      if (token !== generacion) return
      const actual = edicion.inscripciones
      const filas = inscripciones
        .map(
          (inscripcion) => `<tr>
            <td>${esc(inscripcion.estudiante_nombre)}</td>
            <td class="celda-materia">${esc(inscripcion.materia_nombre)}</td>
            <td><span class="codigo-seccion">${esc(inscripcion.seccion_codigo)}</span></td>
            <td>${esc(inscripcion.periodo_nombre)}</td>
            <td>${fecha(inscripcion.fecha_inscripcion)}</td>
            <td class="acciones-tabla">
              ${botonMini('Editar', 'editar', inscripcion.id)}
              ${botonMini('Eliminar', 'eliminar', inscripcion.id)}
            </td>
          </tr>`,
        )
        .join('')

      contenido.innerHTML = `
        <form id="form-inscripcion" class="formulario-panel">
          <h2>${actual ? 'Editar inscripción' : 'Nueva inscripción'}</h2>
          ${rejillaCampos(
            campoSelect({
              nombre: 'estudiante',
              etiqueta: 'Estudiante',
              opcionesHtml: opciones(estudiantes, {
                etiqueta: etiquetaUsuario,
                vacio: estudiantes.length
                  ? 'Selecciona un estudiante'
                  : 'No hay estudiantes activos',
                seleccionado: actual?.estudiante,
              }),
              requerido: true,
            }),
            campoSelect({
              nombre: 'seccion',
              etiqueta: 'Sección',
              opcionesHtml: opciones(secciones, {
                etiqueta: etiquetaSeccion,
                vacio: secciones.length
                  ? 'Selecciona una sección'
                  : 'No hay secciones registradas',
                seleccionado: actual?.seccion,
              }),
              requerido: true,
            }),
          )}
          ${accionesFormulario(actual, 'inscripciones', 'Crear inscripción')}
        </form>
        <h3>Inscripciones registradas</h3>
        ${tabla(
          ['Estudiante', 'Materia', 'Sección', 'Período', 'Fecha', 'Acciones'],
          filas,
          'Todavía no hay inscripciones registradas.',
        )}`

      const form = contenido.querySelector('#form-inscripcion')
      form.addEventListener('submit', async (evento) => {
        evento.preventDefault()
        const boton = form.querySelector('button[type="submit"]')
        boton.disabled = true
        const datos = {
          estudiante: Number(form.elements.estudiante.value),
          seccion: Number(form.elements.seccion.value),
        }
        try {
          if (actual) {
            await actualizarInscripcion(actual.id, datos)
          } else {
            await crearInscripcion(datos)
          }
          edicion.inscripciones = null
          mensaje('Inscripción guardada correctamente.', 'success')
          if (activa === 'inscripciones') await renderInscripciones()
        } catch (error) {
          mensaje(error.message, 'error')
          boton.disabled = false
        }
      })
      conectarCancelar(form, async () => {
        edicion.inscripciones = null
        await renderInscripciones()
      })
      conectarAcciones(contenido, {
        editar: async (id) => {
          edicion.inscripciones = inscripciones.find(
            (inscripcion) => inscripcion.id === id,
          )
          await renderInscripciones()
          desplazarA('#form-inscripcion', '#estudiante')
        },
        eliminar: async (id) => {
          const inscripcion = inscripciones.find((item) => item.id === id)
          if (
            !confirmar(
              `¿Eliminar la inscripción de "${inscripcion?.estudiante_nombre}" en ${inscripcion?.materia_nombre} ${inscripcion?.seccion_codigo}?`,
            )
          ) {
            return
          }
          try {
            await eliminarInscripcion(id)
            edicion.inscripciones = null
            mensaje('Inscripción eliminada correctamente.', 'success')
            if (activa === 'inscripciones') await renderInscripciones()
          } catch (error) {
            mensaje(error.message, 'error')
          }
        },
      })
    } catch (error) {
      if (token !== generacion) return
      contenido.innerHTML = `<p class="mensaje error">${esc(error.message)}</p>`
    }
  }

  // ---------- Anuncios ----------

  async function renderAnuncios() {
    const token = ++generacion
    contenido.innerHTML = '<p class="texto-ayuda">Cargando anuncios…</p>'
    try {
      const [categorias, secciones, anuncios] = await Promise.all([
        listarCategorias(),
        listarSecciones(),
        listarAnuncios(),
      ])
      if (token !== generacion) return
      const actual = edicion.anuncios
      const filas = anuncios
        .map((anuncio) => {
          const alcance = anuncio.seccion_codigo
            ? `<span class="celda-materia">${esc(anuncio.materia_nombre || '')}</span>
              <span class="codigo-seccion">${esc(anuncio.seccion_codigo)}</span>`
            : 'General'
          return `<tr>
            <td>${esc(anuncio.titulo)}</td>
            <td>${alcance}</td>
            <td>${esc(anuncio.categoria_nombre || '—')}</td>
            <td>${anuncio.publicado ? '<span class="etiqueta">Publicado</span>' : '<span class="etiqueta">Borrador</span>'}</td>
            <td>${esc(anuncio.autor_nombre || 'AulaBoard')}</td>
            <td>${fecha(anuncio.fecha_publicacion)}</td>
            <td class="acciones-tabla">
              ${botonMini('Editar', 'editar', anuncio.id)}
              ${botonMini('Eliminar', 'eliminar', anuncio.id)}
            </td>
          </tr>`
        })
        .join('')

      contenido.innerHTML = `
        <div class="panel-bloque-cabecera cabecera-feed-anuncios">
          <h2>Anuncios</h2>
          <button class="boton boton-secundario boton-mini" type="button"
            id="ir-gestion-anuncios">Gestionar anuncios</button>
        </div>
        <div id="feed-anuncios-gestion" class="rejilla"></div>
        <form id="form-anuncio-gestion" class="formulario-panel">
          <h2>${actual ? 'Editar anuncio' : 'Nuevo anuncio'}</h2>
          ${campoTexto({
            nombre: 'titulo',
            etiqueta: 'Título',
            valor: actual?.titulo || '',
            requerido: true,
            maxlength: 150,
          })}
          ${campoArea({
            nombre: 'contenido',
            etiqueta: 'Contenido',
            valor: actual?.contenido || '',
            filas: 4,
            requerido: true,
          })}
          ${rejillaCampos(
            campoSelect({
              nombre: 'categoria',
              etiqueta: 'Categoría',
              opcionesHtml: opciones(categorias, {
                etiqueta: 'nombre',
                vacio: 'Sin categoría',
                seleccionado: actual?.categoria,
              }),
            }),
            campoSelect({
              nombre: 'seccion',
              etiqueta: 'Sección',
              opcionesHtml: opciones(secciones, {
                etiqueta: etiquetaSeccion,
                vacio: 'Anuncio general',
                seleccionado: actual?.seccion,
              }),
            }),
          )}
          ${rejillaCampos(
            campoTexto({
              nombre: 'fecha_vencimiento',
              etiqueta: 'Fecha de vencimiento',
              tipo: 'date',
              valor: actual?.fecha_vencimiento || '',
            }),
            campoCheckbox({
              nombre: 'publicado',
              etiqueta: 'Publicado',
              marcado: actual?.publicado ?? true,
            }),
          )}
          ${accionesFormulario(actual, 'anuncios', 'Crear anuncio')}
        </form>
        <h3>Anuncios registrados</h3>
        ${tabla(
          [
            'Título',
            'Alcance',
            'Categoría',
            'Estado',
            'Autor',
            'Fecha',
            'Acciones',
          ],
          filas,
          'Todavía no hay anuncios registrados.',
        )}`

      pintarAnuncios(
        contenido.querySelector('#feed-anuncios-gestion'),
        anuncios,
      )
      contenido
        .querySelector('#ir-gestion-anuncios')
        .addEventListener('click', () => {
          desplazarA('#form-anuncio-gestion', '#titulo')
        })

      const form = contenido.querySelector('#form-anuncio-gestion')
      form.addEventListener('submit', async (evento) => {
        evento.preventDefault()
        const boton = form.querySelector('button[type="submit"]')
        boton.disabled = true
        const datos = {
          titulo: form.elements.titulo.value.trim(),
          contenido: form.elements.contenido.value.trim(),
          categoria: form.elements.categoria.value
            ? Number(form.elements.categoria.value)
            : null,
          seccion: form.elements.seccion.value
            ? Number(form.elements.seccion.value)
            : null,
          publicado: form.elements.publicado.checked,
          fecha_vencimiento: form.elements.fecha_vencimiento.value || null,
        }
        try {
          if (actual) {
            await actualizarAnuncio(actual.id, datos)
          } else {
            await crearAnuncio(datos)
          }
          edicion.anuncios = null
          mensaje('Anuncio guardado correctamente.', 'success')
          if (activa === 'anuncios') await renderAnuncios()
        } catch (error) {
          mensaje(error.message, 'error')
          boton.disabled = false
        }
      })
      conectarCancelar(form, async () => {
        edicion.anuncios = null
        await renderAnuncios()
      })
      conectarAcciones(contenido, {
        editar: async (id) => {
          edicion.anuncios = anuncios.find((anuncio) => anuncio.id === id)
          await renderAnuncios()
          desplazarA('#form-anuncio-gestion', '#titulo')
        },
        eliminar: async (id) => {
          const anuncio = anuncios.find((item) => item.id === id)
          if (!confirmar(`¿Eliminar el anuncio "${anuncio?.titulo}"?`)) {
            return
          }
          try {
            await eliminarAnuncio(id)
            edicion.anuncios = null
            mensaje('Anuncio eliminado correctamente.', 'success')
            if (activa === 'anuncios') await renderAnuncios()
          } catch (error) {
            mensaje(error.message, 'error')
          }
        },
      })
    } catch (error) {
      if (token !== generacion) return
      contenido.innerHTML = `<p class="mensaje error">${esc(error.message)}</p>`
    }
  }

  // ---------- Estadísticas ----------

  async function renderEstadisticas() {
    const token = ++generacion
    contenido.innerHTML = '<p class="texto-ayuda">Cargando estadísticas…</p>'
    try {
      const datos = await obtenerEstadisticas()
      if (token !== generacion) return
      const usuarios = datos.usuarios
      const academico = datos.academico
      const anuncios = datos.anuncios
      contenido.innerHTML = `
        <div class="pila">
          <section>
            <div class="panel-bloque-cabecera">
              <h2>Resumen de usuarios</h2>
            </div>
            <div class="panel-metricas">
              ${metrica('Usuarios totales', usuarios.total)}
              ${metrica('Usuarios activos', usuarios.activos)}
              ${metrica('Usuarios inactivos', usuarios.inactivos)}
              ${metrica('Estudiantes activos', usuarios.estudiantes_activos)}
              ${metrica('Docentes activos', usuarios.docentes_activos)}
              ${metrica('Coordinadores activos', usuarios.coordinadores_activos)}
              ${metrica('Administradores activos', usuarios.administradores_activos)}
            </div>
          </section>
          <section>
            <div class="panel-bloque-cabecera">
              <h2>Resumen académico</h2>
            </div>
            <div class="panel-metricas">
              ${metrica('Períodos', academico.periodos)}
              ${metrica('Períodos activos', academico.periodos_activos)}
              ${metrica(
                'Período activo',
                academico.periodo_activo || 'Sin activar',
                'panel-metrica-texto',
              )}
              ${metrica('Materias', academico.materias)}
              ${metrica('Secciones', academico.secciones)}
              ${metrica('Inscripciones', academico.inscripciones)}
              ${metrica('Secciones sin docente', academico.secciones_sin_docente)}
              ${metrica(
                'Estudiantes sin inscripción',
                academico.estudiantes_sin_inscripcion,
              )}
            </div>
          </section>
          <section>
            <div class="panel-bloque-cabecera">
              <h2>Resumen de anuncios</h2>
            </div>
            <div class="panel-metricas">
              ${metrica('Anuncios totales', anuncios.total)}
              ${metrica('Publicados', anuncios.publicados)}
              ${metrica('Borradores', anuncios.borradores)}
              ${metrica('Generales', anuncios.generales)}
              ${metrica('Por sección', anuncios.por_seccion)}
              ${metrica('Categorías', anuncios.categorias)}
            </div>
          </section>
        </div>`
    } catch (error) {
      if (token !== generacion) return
      contenido.innerHTML = `<p class="mensaje error">${esc(error.message)}</p>`
    }
  }

  // ---------- Control de pestañas ----------

  async function renderActiva() {
    if (activa === 'periodos') return renderPeriodos()
    if (activa === 'materias') return renderMaterias()
    if (activa === 'secciones') return renderSecciones()
    if (activa === 'inscripciones') return renderInscripciones()
    if (activa === 'estadisticas') return renderEstadisticas()
    return renderAnuncios()
  }

  await renderActiva()
}
