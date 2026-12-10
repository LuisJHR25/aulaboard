// Utilidades compartidas por las vistas del frontend.

// Escapa texto antes de insertarlo como HTML.
export function esc(valor) {
  return String(valor ?? '').replace(/[&<>"']/g, (caracter) => {
    const mapa = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }
    return mapa[caracter]
  })
}

// Formatea una fecha ISO o una fecha sin hora al estilo de Venezuela.
export function fecha(valor) {
  if (!valor) return ''
  const soloFecha = /^\d{4}-\d{2}-\d{2}$/.test(valor)
  const date = soloFecha ? new Date(`${valor}T00:00:00`) : new Date(valor)
  if (Number.isNaN(date.getTime())) return String(valor)
  return date.toLocaleDateString('es-VE', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

// Muestra un mensaje global de éxito o error.
export function mensaje(texto, tipo = 'success') {
  const contenedor = document.querySelector('#mensajes')
  if (!contenedor) return
  contenedor.innerHTML = texto
    ? `<div class="mensaje ${tipo}">${esc(texto)}</div>`
    : ''
}

export function limpiarMensaje() {
  mensaje('')
}

// Indica si el rol puede publicar anuncios.
export function puedePublicar(rol) {
  return ['ADMIN', 'COORD', 'DOC'].includes(rol)
}

// Indica si el rol pertenece al panel de gestión.
export function esGestion(rol) {
  return ['ADMIN', 'COORD'].includes(rol)
}

// Desplaza la página hasta un elemento y permite enfocar un campo.
export function desplazarA(selector, selectorFoco) {
  const elemento = document.querySelector(selector)
  if (!elemento) return
  const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  elemento.scrollIntoView({
    behavior: reducido ? 'auto' : 'smooth',
    block: 'start',
  })
  if (selectorFoco) {
    const foco = document.querySelector(selectorFoco)
    if (foco) {
      window.setTimeout(() => foco.focus(), reducido ? 0 : 350)
    }
  }
}

// Genera opciones de un select a partir de una lista de objetos.
export function opciones(items, config = {}) {
  const {
    valor = 'id',
    etiqueta = 'nombre',
    vacio = null,
    seleccionado = null,
  } = config
  const partes = []
  if (vacio !== null) {
    partes.push(`<option value="">${esc(vacio)}</option>`)
  }
  items.forEach((item) => {
    const value = item[valor]
    const text =
      typeof etiqueta === 'function' ? etiqueta(item) : item[etiqueta]
    const selected = String(value) === String(seleccionado) ? ' selected' : ''
    partes.push(
      `<option value="${esc(value)}"${selected}>${esc(text)}</option>`,
    )
  })
  return partes.join('')
}

// Agrupa campos en una rejilla adaptable.
export function rejillaCampos(...campos) {
  return `<div class="rejilla-campos">${campos.join('')}</div>`
}

// Campo de texto, correo, fecha o número.
export function campoTexto(config) {
  const {
    nombre,
    etiqueta,
    valor = '',
    tipo = 'text',
    requerido = false,
    ayuda = '',
    ...extra
  } = config
  const atributos = Object.entries(extra)
    .map(([clave, dato]) => `${clave}="${esc(dato)}"`)
    .join(' ')
  return `<div class="grupo-campo">
    <label for="${esc(nombre)}">${esc(etiqueta)}</label>
    <input class="campo" id="${esc(nombre)}" name="${esc(nombre)}"
      type="${esc(tipo)}" value="${esc(valor)}"
      ${requerido ? 'required' : ''} ${atributos} />
    ${ayuda ? `<p class="texto-ayuda">${esc(ayuda)}</p>` : ''}
  </div>`
}

// Campo de área de texto.
export function campoArea(config) {
  const {
    nombre,
    etiqueta,
    valor = '',
    filas = 4,
    requerido = false,
    ayuda = '',
    maxlength = '',
  } = config
  return `<div class="grupo-campo">
    <label for="${esc(nombre)}">${esc(etiqueta)}</label>
    <textarea class="campo" id="${esc(nombre)}" name="${esc(nombre)}"
      rows="${filas}" ${requerido ? 'required' : ''}
      ${maxlength ? `maxlength="${maxlength}"` : ''}>${esc(valor)}</textarea>
    ${ayuda ? `<p class="texto-ayuda">${esc(ayuda)}</p>` : ''}
  </div>`
}

// Campo select con opciones ya renderizadas.
export function campoSelect(config) {
  const {
    nombre,
    etiqueta,
    opcionesHtml,
    requerido = false,
    ayuda = '',
  } = config
  return `<div class="grupo-campo">
    <label for="${esc(nombre)}">${esc(etiqueta)}</label>
    <select class="campo" id="${esc(nombre)}" name="${esc(nombre)}"
      ${requerido ? 'required' : ''}>${opcionesHtml}</select>
    ${ayuda ? `<p class="texto-ayuda">${esc(ayuda)}</p>` : ''}
  </div>`
}

// Campo de casilla para valores booleanos.
export function campoCheckbox(config) {
  const { nombre, etiqueta, marcado = false, ayuda = '' } = config
  return `<div class="grupo-campo grupo-checkbox">
    <label class="etiqueta-checkbox" for="${esc(nombre)}">
      <input id="${esc(nombre)}" name="${esc(nombre)}" type="checkbox"
        ${marcado ? 'checked' : ''} />
      <span>${esc(etiqueta)}</span>
    </label>
    ${ayuda ? `<p class="texto-ayuda">${esc(ayuda)}</p>` : ''}
  </div>`
}

// Pide confirmación antes de una acción destructiva.
export function confirmar(texto) {
  return window.confirm(texto)
}

// Botón compacto para las acciones de una tabla.
export function botonMini(texto, accion, id, tipo = 'button') {
  return `<button class="boton boton-secundario boton-mini" type="${tipo}"
    data-accion="${esc(accion)}" data-id="${esc(id)}">${esc(texto)}</button>`
}
