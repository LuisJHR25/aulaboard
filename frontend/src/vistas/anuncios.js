// Listado y publicación de anuncios compartidos por los paneles docente y estudiante.
import {
  crearAnuncio,
  listarAnuncios,
  listarCategorias,
  listarSecciones,
} from '../api.js'
import {
  campoArea,
  campoSelect,
  campoTexto,
  desplazarA,
  esc,
  fecha,
  mensaje,
  opciones,
  puedePublicar,
  rejillaCampos,
} from '../ui.js'

// Pinta una tarjeta con los datos del anuncio.
function htmlAnuncio(anuncio) {
  const alcance = anuncio.seccion_codigo
    ? `<p class="alcance-anuncio">
        <span class="alcance-materia">${esc(anuncio.materia_nombre || '')}</span>
        <span class="codigo-seccion">${esc(anuncio.seccion_codigo)}</span>
      </p>`
    : '<p class="alcance-anuncio"><span class="etiqueta">Anuncio general</span></p>'
  const categoria = anuncio.categoria_nombre
    ? `<span class="etiqueta">${esc(anuncio.categoria_nombre)}</span>`
    : ''
  const borrador =
    anuncio.publicado === false
      ? '<span class="etiqueta">Borrador</span>'
      : ''
  const etiquetas = [categoria, borrador].filter(Boolean).join('')
  return `<article class="tarjeta">
    <h2>${esc(anuncio.titulo)}</h2>
    <p>${esc(anuncio.contenido)}</p>
    ${alcance}
    <span class="vista-previa-meta">${esc(anuncio.autor_nombre || 'AulaBoard')}</span>
    <span class="vista-previa-meta">${fecha(anuncio.fecha_publicacion)}</span>
    ${etiquetas ? `<div class="etiquetas-anuncio">${etiquetas}</div>` : ''}
  </article>`
}

// Pinta un listado de anuncios en el contenedor indicado.
export function pintarAnuncios(contenedor, anuncios) {
  if (!contenedor) return
  if (!anuncios.length) {
    contenedor.innerHTML =
      '<p class="texto-ayuda">Todavía no hay anuncios para mostrar.</p>'
    return
  }
  contenedor.innerHTML = anuncios.map(htmlAnuncio).join('')
}

// Carga y pinta los anuncios visibles para el usuario.
export async function cargarAnuncios(contenedor) {
  if (!contenedor) return
  contenedor.innerHTML = '<p class="texto-ayuda">Cargando anuncios…</p>'
  try {
    const anuncios = await listarAnuncios()
    pintarAnuncios(contenedor, anuncios)
  } catch (error) {
    contenedor.innerHTML = `<p class="mensaje error">${esc(error.message)}</p>`
  }
}

// Prepara el formulario de publicación para docentes y gestión.
async function prepararFormularioPublicacion(bloque, usuario, alPublicar) {
  if (!bloque) return
  try {
    const [categorias, todasLasSecciones] = await Promise.all([
      listarCategorias(),
      listarSecciones(),
    ])
    const secciones =
      usuario.rol === 'DOC'
        ? todasLasSecciones.filter(
            (seccion) => seccion.docente === usuario.id,
          )
        : todasLasSecciones

    if (usuario.rol === 'DOC' && !secciones.length) {
      bloque.innerHTML = `
        <h2>Publicar anuncio</h2>
        <p class="texto-ayuda">
          Todavía no tienes secciones asignadas. Pide a coordinación que te
          asigne una sección para poder publicar.
        </p>`
      return
    }

    const opcionesCategorias = opciones(categorias, {
      etiqueta: 'nombre',
      vacio: 'Sin categoría',
    })
    const opcionesSecciones =
      usuario.rol === 'DOC'
        ? opciones(secciones, {
            etiqueta: (seccion) =>
              `${seccion.materia_nombre} ${seccion.codigo}`,
          })
        : opciones(secciones, {
            etiqueta: (seccion) =>
              `${seccion.materia_nombre} ${seccion.codigo} (${seccion.periodo_nombre})`,
            vacio: 'Anuncio general (toda la carrera)',
          })

    bloque.innerHTML = `
      <h2>Publicar anuncio</h2>
      <p class="texto-ayuda">Los anuncios generales llegan a toda la carrera.</p>
      <form id="form-anuncio">
        ${campoTexto({
          nombre: 'titulo',
          etiqueta: 'Título',
          requerido: true,
          maxlength: 150,
        })}
        ${campoArea({
          nombre: 'contenido',
          etiqueta: 'Contenido',
          requerido: true,
          filas: 4,
        })}
        ${rejillaCampos(
          campoSelect({
            nombre: 'categoria',
            etiqueta: 'Categoría',
            opcionesHtml: opcionesCategorias,
          }),
          campoSelect({
            nombre: 'seccion',
            etiqueta: 'Sección',
            opcionesHtml: opcionesSecciones,
            requerido: usuario.rol === 'DOC',
          }),
        )}
        <div class="acciones">
          <button class="boton" type="submit">Publicar</button>
          <button class="boton boton-secundario" type="button"
            data-accion="volver-anuncios">Volver a anuncios</button>
        </div>
      </form>`

    const form = bloque.querySelector('#form-anuncio')
    form
      .querySelector('[data-accion="volver-anuncios"]')
      .addEventListener('click', () => {
        desplazarA('#lista-anuncios')
      })

    form.addEventListener('submit', async (evento) => {
      evento.preventDefault()
      const boton = form.querySelector('button[type="submit"]')
      boton.disabled = true
      try {
        await crearAnuncio({
          titulo: form.elements.titulo.value.trim(),
          contenido: form.elements.contenido.value.trim(),
          categoria: form.elements.categoria.value
            ? Number(form.elements.categoria.value)
            : null,
          seccion: form.elements.seccion.value
            ? Number(form.elements.seccion.value)
            : null,
          publicado: true,
        })
        form.reset()
        mensaje('Anuncio publicado correctamente.', 'success')
        await alPublicar()
      } catch (error) {
        mensaje(error.message, 'error')
      } finally {
        boton.disabled = false
      }
    })
  } catch (error) {
    bloque.innerHTML = `
      <h2>Publicar anuncio</h2>
      <p class="mensaje error">${esc(error.message)}</p>`
  }
}

// Monta el listado y, cuando corresponde, el formulario de publicación.
export async function montarAnuncios({
  usuario,
  contenedorLista,
  contenedorPublicar,
  alPublicar,
}) {
  const recargar = async () => {
    await cargarAnuncios(contenedorLista)
    if (alPublicar) await alPublicar()
  }
  await cargarAnuncios(contenedorLista)
  if (contenedorPublicar && puedePublicar(usuario.rol)) {
    await prepararFormularioPublicacion(
      contenedorPublicar,
      usuario,
      recargar,
    )
  }
}
