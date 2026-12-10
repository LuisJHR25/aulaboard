// Vista principal del frontend Vite de AulaBoard.
// Consume la API REST con JWT y despacha el panel según el rol.
import './estilos.css'
import {
  borrarTokens,
  haySesion,
  iniciarSesion,
  obtenerPerfil,
  registrarUsuario,
} from './api.js'
import { campoTexto, esc, limpiarMensaje, mensaje } from './ui.js'
import { vistaDocente } from './vistas/docente.js'
import { vistaEstudiante } from './vistas/estudiante.js'
import { vistaGestion } from './vistas/gestion.js'

const app = document.querySelector('#app')

// Guarda al usuario autenticado para las vistas del panel.
const state = { usuario: null }

// ---------- Navegación y tema ----------

// Arma la navegación según la sesión y conecta el switch de tema.
function renderNav() {
  const nav = document.querySelector('#navegacion')
  if (!nav) return
  const usuario = state.usuario

  const sesion = usuario
    ? `<a href="#" data-accion="panel">Mi panel</a>
       <span class="usuario">
         <span class="usuario-nombre">${esc(usuario.nombre)}</span>
         <span class="usuario-rol">${esc(usuario.rol_display)}</span>
       </span>
       <a href="#" data-accion="salir">Cerrar sesión</a>`
    : `<a href="#" data-accion="login">Iniciar sesión</a>
       <a href="#" data-accion="registro">Registrarse</a>`

  nav.innerHTML = `${sesion}
    <button class="tema-switch" type="button" data-theme-toggle role="switch"
      aria-checked="false" aria-label="Tema oscuro" title="Cambiar tema">
      <span class="tema-switch-pista" aria-hidden="true">
        <span class="tema-switch-bola"></span>
      </span>
    </button>`

  nav.querySelectorAll('[data-accion]').forEach((enlace) => {
    enlace.addEventListener('click', (evento) => {
      evento.preventDefault()
      const accion = enlace.dataset.accion
      if (accion === 'salir') {
        borrarTokens()
        state.usuario = null
        renderNav()
        vistaLogin()
        mensaje('Sesión cerrada.', 'success')
      } else if (accion === 'panel' && state.usuario) {
        vistaPanel()
      } else if (accion === 'registro') {
        vistaRegistro()
      } else {
        vistaLogin()
      }
    })
  })

  initTema()
}

// Indica si ya se escuchó el cambio de preferencia del sistema.
let mediaTemaConectado = false

// Sincroniza el switch con el tema actual y guarda la preferencia.
function initTema() {
  const root = document.documentElement
  const toggle = document.querySelector('[data-theme-toggle]')
  if (!toggle) return
  const media = window.matchMedia('(prefers-color-scheme: dark)')
  const guardado = () => {
    try {
      return localStorage.getItem('aulaboard-tema')
    } catch (error) {
      return null
    }
  }
  const actual = () =>
    root.dataset.mode || (media.matches ? 'dark' : 'light')
  const update = () => {
    toggle.setAttribute('aria-checked', actual() === 'dark' ? 'true' : 'false')
  }
  update()
  toggle.addEventListener('click', () => {
    const siguiente = actual() === 'dark' ? 'light' : 'dark'
    root.dataset.mode = siguiente
    try {
      localStorage.setItem('aulaboard-tema', siguiente)
    } catch (error) {}
    update()
  })
  // El cambio automático del sistema solo se escucha una vez.
  if (!mediaTemaConectado && media.addEventListener) {
    mediaTemaConectado = true
    media.addEventListener('change', () => {
      if (!guardado()) {
        const nuevo = document.querySelector('[data-theme-toggle]')
        if (nuevo) {
          nuevo.setAttribute(
            'aria-checked',
            media.matches ? 'true' : 'false',
          )
        }
      }
    })
  }
}

// ---------- Autenticación ----------

// Portada con el formulario de inicio de sesión.
function vistaLogin() {
  limpiarMensaje()
  app.innerHTML = `
    <section class="hero">
      <h1>Anuncios académicos en un solo lugar</h1>
      <p>
        AulaBoard centraliza los anuncios generales y los avisos de tus
        secciones. Inicia sesión para consultar tu tablero.
      </p>
    </section>

    <section class="tarjeta formulario">
      <h1>Iniciar sesión</h1>
      <p class="texto-ayuda">
        Usa una cuenta de estudiante, docente o gestión académica.
      </p>
      <form id="form-login">
        ${campoTexto({
          nombre: 'username',
          etiqueta: 'Nombre de usuario',
          requerido: true,
          maxlength: 150,
          placeholder: 'Tu nombre de usuario',
          autocomplete: 'username',
          autofocus: true,
        })}
        ${campoTexto({
          nombre: 'password',
          etiqueta: 'Contraseña',
          tipo: 'password',
          requerido: true,
          placeholder: 'Tu contraseña',
          autocomplete: 'current-password',
        })}
        <div class="acciones">
          <button class="boton" type="submit">Entrar</button>
          <button class="boton boton-secundario" type="button" id="ir-registro">
            Crear cuenta
          </button>
        </div>
      </form>
    </section>`

  const form = document.querySelector('#form-login')
  form.addEventListener('submit', async (evento) => {
    evento.preventDefault()
    const boton = form.querySelector('button[type="submit"]')
    boton.disabled = true
    try {
      await iniciarSesion(
        form.elements.username.value,
        form.elements.password.value,
      )
      state.usuario = await obtenerPerfil()
      renderNav()
      await vistaPanel()
      mensaje(`Bienvenido, ${state.usuario.nombre}.`, 'success')
    } catch (error) {
      mensaje(error.message, 'error')
    } finally {
      boton.disabled = false
    }
  })

  document.querySelector('#ir-registro').addEventListener('click', () => {
    vistaRegistro()
  })
}

// Formulario de registro público de estudiantes.
function vistaRegistro() {
  limpiarMensaje()
  app.innerHTML = `
    <section class="hero">
      <h1>Crear cuenta de estudiante</h1>
      <p>
        Regístrate para seguir las secciones de tu carrera y recibir sus
        anuncios. Los demás roles se asignan desde la administración.
      </p>
    </section>

    <section class="tarjeta formulario">
      <h1>Registro</h1>
      <form id="form-registro">
        ${campoTexto({
          nombre: 'username',
          etiqueta: 'Nombre de usuario',
          requerido: true,
          maxlength: 150,
          placeholder: 'Ejemplo: pedro.estudiante',
          autocomplete: 'username',
          ayuda:
            'Requerido. 150 caracteres o menos. Puedes usar letras, números y @/./+/-/_.',
        })}
        ${campoTexto({
          nombre: 'first_name',
          etiqueta: 'Nombres',
          requerido: true,
          maxlength: 150,
          placeholder: 'Ejemplo: Pedro',
          autocomplete: 'given-name',
        })}
        ${campoTexto({
          nombre: 'last_name',
          etiqueta: 'Apellidos',
          requerido: true,
          maxlength: 150,
          placeholder: 'Ejemplo: Pérez',
          autocomplete: 'family-name',
        })}
        ${campoTexto({
          nombre: 'email',
          etiqueta: 'Correo electrónico',
          tipo: 'email',
          requerido: true,
          placeholder: 'Ejemplo: pedro@estudiante.com',
          autocomplete: 'email',
        })}
        ${campoTexto({
          nombre: 'password',
          etiqueta: 'Contraseña',
          tipo: 'password',
          requerido: true,
          minlength: 8,
          placeholder: 'Mínimo 8 caracteres',
          autocomplete: 'new-password',
          ayuda:
            'Mínimo 8 caracteres. No puede ser demasiado similar a tus datos, una contraseña común ni estar formada solo por números.',
        })}
        ${campoTexto({
          nombre: 'password2',
          etiqueta: 'Confirmar contraseña',
          tipo: 'password',
          requerido: true,
          minlength: 8,
          placeholder: 'Repite la contraseña',
          autocomplete: 'new-password',
          ayuda: 'Repite la contraseña para confirmarla.',
        })}
        <div class="acciones">
          <button class="boton" type="submit">Crear cuenta</button>
          <button class="boton boton-secundario" type="button" id="ir-login">
            Volver
          </button>
        </div>
      </form>
    </section>`

  const form = document.querySelector('#form-registro')
  form.addEventListener('submit', async (evento) => {
    evento.preventDefault()
    const boton = form.querySelector('button[type="submit"]')
    boton.disabled = true
    try {
      await registrarUsuario({
        username: form.elements.username.value.trim(),
        first_name: form.elements.first_name.value.trim(),
        last_name: form.elements.last_name.value.trim(),
        email: form.elements.email.value.trim(),
        password: form.elements.password.value,
        password2: form.elements.password2.value,
      })
      vistaLogin()
      mensaje('Cuenta creada. Ya puedes iniciar sesión.', 'success')
    } catch (error) {
      mensaje(error.message, 'error')
    } finally {
      boton.disabled = false
    }
  })

  document.querySelector('#ir-login').addEventListener('click', () => {
    vistaLogin()
  })
}

// ---------- Panel por rol ----------

// Despacha la vista del panel según el rol del usuario autenticado.
async function vistaPanel() {
  limpiarMensaje()
  const usuario = state.usuario
  if (!usuario) {
    vistaLogin()
    return
  }
  if (usuario.rol === 'EST') {
    await vistaEstudiante({ app, usuario })
  } else if (usuario.rol === 'DOC') {
    await vistaDocente({ app, usuario })
  } else {
    await vistaGestion({ app, usuario })
  }
}

// ---------- Arranque ----------

async function iniciar() {
  renderNav()
  if (haySesion()) {
    try {
      state.usuario = await obtenerPerfil()
    } catch (error) {
      borrarTokens()
      state.usuario = null
    }
  }
  renderNav()
  if (state.usuario) {
    await vistaPanel()
  } else {
    vistaLogin()
  }
}

iniciar()
