// Cliente de la API REST de AulaBoard.
// Centraliza la URL base, el manejo de los tokens JWT y las peticiones fetch.

// URL del backend; en Docker se inyecta mediante VITE_API_URL.
const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:8000').replace(
  /\/$/,
  '',
)

// Claves de localStorage donde se guardan los tokens JWT.
const ACCESS_KEY = 'aulaboard-access'
const REFRESH_KEY = 'aulaboard-refresh'

export function getAccessToken() {
  return localStorage.getItem(ACCESS_KEY)
}

export function getRefreshToken() {
  return localStorage.getItem(REFRESH_KEY)
}

export function guardarTokens(access, refresh) {
  // El refresh solo se actualiza cuando el backend entrega uno nuevo.
  if (access) localStorage.setItem(ACCESS_KEY, access)
  if (refresh) localStorage.setItem(REFRESH_KEY, refresh)
}

export function borrarTokens() {
  localStorage.removeItem(ACCESS_KEY)
  localStorage.removeItem(REFRESH_KEY)
}

export function haySesion() {
  return Boolean(getAccessToken())
}

// Convierte la respuesta en JSON cuando existe contenido.
async function leerRespuesta(respuesta) {
  if (respuesta.status === 204) return null
  const texto = await respuesta.text()
  if (!texto) return null
  try {
    return JSON.parse(texto)
  } catch (error) {
    return texto
  }
}

// Etiquetas en español para los campos que valida el backend.
const ETIQUETAS_CAMPO = {
  username: 'Usuario',
  password: 'Contraseña',
  password2: 'Confirmar contraseña',
  first_name: 'Nombres',
  last_name: 'Apellidos',
  email: 'Correo electrónico',
  rol: 'Rol',
  nombre: 'Nombre',
  descripcion: 'Descripción',
  codigo: 'Código',
  fecha_inicio: 'Fecha de inicio',
  fecha_fin: 'Fecha de fin',
  activo: 'Activo',
  materia: 'Materia',
  periodo: 'Período',
  docente: 'Docente',
  seccion: 'Sección',
  estudiante: 'Estudiante',
  titulo: 'Título',
  contenido: 'Contenido',
  categoria: 'Categoría',
  publicado: 'Publicado',
  fecha_vencimiento: 'Fecha de vencimiento',
  detail: '',
  non_field_errors: '',
}

// Construye un mensaje legible a partir de los errores de DRF.
function describirError(data, status) {
  if (data && typeof data === 'object') {
    // La sesión expirada se muestra con un texto propio en español.
    if (data.code === 'token_not_valid') {
      return 'Tu sesión expiró. Inicia sesión nuevamente.'
    }
    if (data.detail) return String(data.detail)
    const partes = Object.entries(data).map(([campo, valor]) => {
      const mensaje = Array.isArray(valor) ? valor.join(' ') : String(valor)
      const etiqueta = ETIQUETAS_CAMPO[campo]
      if (etiqueta === undefined) return `${campo}: ${mensaje}`
      return etiqueta ? `${etiqueta}: ${mensaje}` : mensaje
    })
    if (partes.length) return partes.join(' ')
  }
  if (typeof data === 'string' && data) return data
  return `Error ${status} al comunicarse con el servidor.`
}

// Pide un nuevo token de acceso usando el refresh guardado.
async function renovarToken() {
  const refresh = getRefreshToken()
  if (!refresh) return false
  const respuesta = await fetch(`${API_URL}/api/auth/token/refresh/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh }),
  })
  if (!respuesta.ok) {
    borrarTokens()
    return false
  }
  const data = await respuesta.json()
  guardarTokens(data.access)
  return true
}

// Petición genérica con cabecera Authorization y reintento tras renovar.
export async function peticion(ruta, opciones = {}, reintentar = true) {
  const { auth = true, ...resto } = opciones
  const headers = { ...(resto.headers || {}) }
  if (resto.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json'
  }
  if (auth && getAccessToken()) {
    headers.Authorization = `Bearer ${getAccessToken()}`
  }

  // Las páginas de DRF entregan una URL absoluta en ``next``.
  const url = /^https?:\/\//.test(ruta) ? ruta : `${API_URL}${ruta}`
  const respuesta = await fetch(url, { ...resto, headers })

  // Si el token expiró, se intenta renovar una sola vez.
  if (respuesta.status === 401 && auth && reintentar) {
    const renovado = await renovarToken()
    if (renovado) return peticion(ruta, opciones, false)
    borrarTokens()
  }

  const data = await leerRespuesta(respuesta)
  if (!respuesta.ok) {
    const error = new Error(describirError(data, respuesta.status))
    error.status = respuesta.status
    error.data = data
    throw error
  }
  return data
}

// Recorre todas las páginas de un listado de DRF.
export async function listarTodo(ruta) {
  const resultados = []
  let siguiente = ruta
  while (siguiente) {
    const pagina = await peticion(siguiente)
    if (Array.isArray(pagina)) {
      resultados.push(...pagina)
      siguiente = null
    } else {
      resultados.push(...(pagina?.results || []))
      siguiente = pagina?.next || null
    }
  }
  return resultados
}

// Añade filtros opcionales a una ruta de listado.
function construirRuta(base, filtros = {}) {
  const params = new URLSearchParams()
  Object.entries(filtros).forEach(([clave, valor]) => {
    if (valor !== undefined && valor !== null && valor !== '') {
      params.set(clave, valor)
    }
  })
  const query = params.toString()
  return query ? `${base}?${query}` : base
}

function crearRecurso(ruta, datos) {
  return peticion(ruta, {
    method: 'POST',
    body: JSON.stringify(datos),
  })
}

function actualizarRecurso(ruta, datos) {
  return peticion(ruta, {
    method: 'PATCH',
    body: JSON.stringify(datos),
  })
}

function eliminarRecurso(ruta) {
  return peticion(ruta, { method: 'DELETE' })
}

// Inicia sesión y guarda el par de tokens entregado por SimpleJWT.
export async function iniciarSesion(username, password) {
  const data = await peticion('/api/auth/token/', {
    method: 'POST',
    auth: false,
    body: JSON.stringify({ username, password }),
  })
  guardarTokens(data.access, data.refresh)
  return data
}

// ---------- Autenticación ----------

export function obtenerPerfil() {
  return peticion('/api/auth/me/')
}

export function registrarUsuario(datos) {
  return peticion('/api/auth/registro/', {
    method: 'POST',
    auth: false,
    body: JSON.stringify(datos),
  })
}

export function listarUsuarios(rol) {
  return listarTodo(construirRuta('/api/auth/usuarios/', { rol }))
}

export function obtenerEstadisticas() {
  return peticion('/api/auth/estadisticas/')
}

// ---------- Períodos académicos ----------

export function listarPeriodos(filtros) {
  return listarTodo(construirRuta('/api/academico/periodos/', filtros))
}

export function crearPeriodo(datos) {
  return crearRecurso('/api/academico/periodos/', datos)
}

export function actualizarPeriodo(id, datos) {
  return actualizarRecurso(`/api/academico/periodos/${id}/`, datos)
}

export function eliminarPeriodo(id) {
  return eliminarRecurso(`/api/academico/periodos/${id}/`)
}

// ---------- Materias ----------

export function listarMaterias(filtros) {
  return listarTodo(construirRuta('/api/academico/materias/', filtros))
}

export function crearMateria(datos) {
  return crearRecurso('/api/academico/materias/', datos)
}

export function actualizarMateria(id, datos) {
  return actualizarRecurso(`/api/academico/materias/${id}/`, datos)
}

export function eliminarMateria(id) {
  return eliminarRecurso(`/api/academico/materias/${id}/`)
}

// ---------- Secciones ----------

export function listarSecciones(filtros) {
  return listarTodo(construirRuta('/api/academico/secciones/', filtros))
}

export function crearSeccion(datos) {
  return crearRecurso('/api/academico/secciones/', datos)
}

export function actualizarSeccion(id, datos) {
  return actualizarRecurso(`/api/academico/secciones/${id}/`, datos)
}

export function eliminarSeccion(id) {
  return eliminarRecurso(`/api/academico/secciones/${id}/`)
}

// ---------- Inscripciones ----------

export function listarInscripciones(filtros) {
  return listarTodo(construirRuta('/api/academico/inscripciones/', filtros))
}

export function crearInscripcion(datos) {
  return crearRecurso('/api/academico/inscripciones/', datos)
}

export function actualizarInscripcion(id, datos) {
  return actualizarRecurso(`/api/academico/inscripciones/${id}/`, datos)
}

export function eliminarInscripcion(id) {
  return eliminarRecurso(`/api/academico/inscripciones/${id}/`)
}

// ---------- Categorías y anuncios ----------

export function listarCategorias(filtros) {
  return listarTodo(construirRuta('/api/anuncios/categorias/', filtros))
}

export function listarAnuncios(filtros) {
  return listarTodo(construirRuta('/api/anuncios/anuncios/', filtros))
}

export function crearAnuncio(datos) {
  return crearRecurso('/api/anuncios/anuncios/', datos)
}

export function actualizarAnuncio(id, datos) {
  return actualizarRecurso(`/api/anuncios/anuncios/${id}/`, datos)
}

export function eliminarAnuncio(id) {
  return eliminarRecurso(`/api/anuncios/anuncios/${id}/`)
}
