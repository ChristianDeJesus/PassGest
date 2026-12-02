// popup.js — Lógica del popup de PassGest

// ─── Estado global ───────────────────────────────────────────────────────────
let todasLasCredenciales = [];
let pantallaActual = 'login';

// ─── Helpers de mensaje al service worker ────────────────────────────────────
function enviarMensaje(type, payload = {}) {
  return new Promise(resolve => {
    chrome.runtime.sendMessage({ type, payload }, resolve);
  });
}

// ─── Helpers de UI ────────────────────────────────────────────────────────────
function mostrarPantalla(id) {
  ['pantalla-login', 'pantalla-principal', 'pantalla-config', 'pantalla-generador']
    .forEach(p => document.getElementById(p).style.display = 'none');
  document.getElementById(id).style.display = 'block';
  pantallaActual = id;
}

function mostrarAlerta(texto, tipo = 'ok') {
  const c = document.getElementById('alerta-container');
  c.innerHTML = `<div class="alerta alerta-${tipo}">${texto}</div>`;
  setTimeout(() => c.innerHTML = '', 3000);
}

function setBotonCargando(btnId, cargando) {
  const btn = document.getElementById(btnId);
  if (cargando) {
    btn.disabled = true;
    btn.dataset.textoPrevio = btn.textContent;
    btn.innerHTML = '<span class="spinner"></span>';
  } else {
    btn.disabled = false;
    btn.textContent = btn.dataset.textoPrevio || 'Listo';
  }
}

// ─── Obtener dominio de la pestaña activa ────────────────────────────────────
async function obtenerDominioActivo() {
  return new Promise(resolve => {
    chrome.tabs.query({ active: true, currentWindow: true }, tabs => {
      try {
        const url = new URL(tabs[0].url);
        resolve(url.hostname.replace(/^www\./, ''));
      } catch {
        resolve('');
      }
    });
  });
}

// ─── Renderizar lista de credenciales ────────────────────────────────────────
function renderizarLista(credenciales) {
  const contenedor = document.getElementById('lista-credenciales');

  if (credenciales.length === 0) {
    contenedor.innerHTML = `
      <div class="estado-vacio">
        <span class="emoji">🔍</span>
        No se encontraron contraseñas
      </div>
    `;
    return;
  }

  contenedor.innerHTML = credenciales.map((c, i) => {
    const inicial = (c.servicio || '?')[0].toUpperCase();
    return `
      <div class="credencial-item" data-idx="${i}">
        <div class="credencial-icono">${inicial}</div>
        <div class="credencial-info">
          <div class="credencial-servicio">${escapeHtml(c.servicio)}</div>
          <div class="credencial-usuario">${escapeHtml(c.usuario)}</div>
        </div>
        <div class="credencial-acciones">
          <button class="btn-accion" data-action="autofill" data-idx="${i}" title="Autocompletar en la página">🖊️</button>
          <button class="btn-accion" data-action="copiar" data-idx="${i}" title="Copiar contraseña">📋</button>
        </div>
      </div>
    `;
  }).join('');

  // Eventos de las acciones
  contenedor.querySelectorAll('[data-action="autofill"]').forEach(btn => {
    btn.addEventListener('click', async e => {
      e.stopPropagation();
      const cred = credenciales[btn.dataset.idx];
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      await enviarMensaje('AUTOFILL', { tabId: tabs[0].id, credencial: cred });
      mostrarAlerta('✅ Autocompletado en la página');
    });
  });

  contenedor.querySelectorAll('[data-action="copiar"]').forEach(btn => {
    btn.addEventListener('click', async e => {
      e.stopPropagation();
      const cred = credenciales[btn.dataset.idx];
      await navigator.clipboard.writeText(cred.contrasena);
      mostrarAlerta('📋 Contraseña copiada al portapapeles');
    });
  });
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ─── Cargar y mostrar bóveda ──────────────────────────────────────────────────
async function cargarBoveda() {
  mostrarPantalla('pantalla-principal');

  const dominio = await obtenerDominioActivo();
  document.getElementById('sitio-actual').textContent = dominio || 'Desconocido';

  const res = await enviarMensaje('GET_ALL_CREDENTIALS');
  if (!res?.ok) {
    mostrarAlerta('Error al cargar la bóveda', 'error');
    return;
  }

  todasLasCredenciales = res.datos || res.contrasenas || [];

  // Mostrar las del sitio actual primero
  const dominioLimpio = dominio.toLowerCase();
  const relevantes = todasLasCredenciales.filter(c =>
    (c.servicio || '').toLowerCase().includes(dominioLimpio) ||
    dominioLimpio.includes((c.servicio || '').toLowerCase())
  );
  const resto = todasLasCredenciales.filter(c => !relevantes.includes(c));
  const ordenado = [...relevantes, ...resto];

  renderizarLista(ordenado);

  // Actualizar subtítulo
  const session = await enviarMensaje('GET_SESSION');
  if (session?.session?.usuario?.nombre) {
    document.getElementById('header-subtitulo').textContent =
      `Hola, ${session.session.usuario.nombre}`;
  }
  document.getElementById('badge-estado').style.display = 'inline';
}

// ─── Buscador en tiempo real ──────────────────────────────────────────────────
document.getElementById('busqueda-input').addEventListener('input', function () {
  const termino = this.value.toLowerCase().trim();
  if (!termino) {
    renderizarLista(todasLasCredenciales);
    return;
  }
  const filtradas = todasLasCredenciales.filter(c =>
    (c.servicio || '').toLowerCase().includes(termino) ||
    (c.usuario || '').toLowerCase().includes(termino) ||
    (c.categoria || '').toLowerCase().includes(termino)
  );
  renderizarLista(filtradas);
});

// ─── LOGIN ────────────────────────────────────────────────────────────────────
document.getElementById('btn-login').addEventListener('click', async () => {
  const correo = document.getElementById('login-correo').value.trim();
  const contrasena = document.getElementById('login-pass').value;
  const codigo2fa = document.getElementById('login-2fa').value.trim();

  if (!correo || !contrasena) {
    mostrarAlerta('Ingresa correo y contraseña', 'error');
    return;
  }

  setBotonCargando('btn-login', true);
  const res = await enviarMensaje('LOGIN', { correo, contrasena, codigo2fa: codigo2fa || undefined });
  setBotonCargando('btn-login', false);

  if (res?.requiere2FA) {
    document.getElementById('grupo-2fa').style.display = 'block';
    mostrarAlerta('Ingresa el código de tu app de 2FA', 'ok');
    return;
  }

  if (res?.ok) {
    await cargarBoveda();
  } else {
    mostrarAlerta(res?.error || 'Credenciales incorrectas', 'error');
  }
});

// Enter en inputs de login
['login-correo', 'login-pass', 'login-2fa'].forEach(id => {
  document.getElementById(id).addEventListener('keydown', e => {
    if (e.key === 'Enter') document.getElementById('btn-login').click();
  });
});

// ─── CERRAR SESIÓN ────────────────────────────────────────────────────────────
document.getElementById('btn-cerrar-sesion').addEventListener('click', async () => {
  await enviarMensaje('LOGOUT');
  document.getElementById('badge-estado').style.display = 'none';
  document.getElementById('header-subtitulo').textContent = 'Bóveda Segura de Contraseñas';
  document.getElementById('login-correo').value = '';
  document.getElementById('login-pass').value = '';
  document.getElementById('login-2fa').value = '';
  document.getElementById('grupo-2fa').style.display = 'none';
  mostrarPantalla('pantalla-login');
});

// ─── BOTÓN AGREGAR NUEVA ──────────────────────────────────────────────────────
document.getElementById('btn-agregar').addEventListener('click', async () => {
  const dominio = await obtenerDominioActivo();
  const servicio = prompt('Nombre del servicio:', dominio || '');
  if (!servicio) return;
  const usuario = prompt('Usuario o correo:');
  if (!usuario) return;
  const contrasena = prompt('Contraseña (deja vacío para generar una):');

  let passGuardar = contrasena;
  if (!passGuardar) {
    const gen = await enviarMensaje('GENERATE_PASSWORD', { longitud: 20 });
    if (gen?.ok) passGuardar = gen.contrasena;
    else { mostrarAlerta('Error al generar contraseña', 'error'); return; }
  }

  const res = await enviarMensaje('SAVE_CREDENTIAL', {
    servicio,
    usuario,
    contrasena: passGuardar,
    categoria: 'Web'
  });

  if (res?.ok) {
    mostrarAlerta('✅ Guardada en PassGest');
    await cargarBoveda();
  } else {
    mostrarAlerta(res?.error || 'Error al guardar', 'error');
  }
});

// ─── ABRIR FRONTEND WEB ───────────────────────────────────────────────────────
document.getElementById('btn-web').addEventListener('click', async () => {
  const config = await enviarMensaje('GET_CONFIG');
  const baseUrl = (config?.config?.apiUrl || 'http://localhost:3001/api')
    .replace('/api', '');
  chrome.tabs.create({ url: `${baseUrl}` });
});

// ─── NAVEGACIÓN A CONFIGURACIÓN ───────────────────────────────────────────────
document.getElementById('btn-config').addEventListener('click', async () => {
  const config = await enviarMensaje('GET_CONFIG');
  document.getElementById('config-api-url').value = config?.config?.apiUrl || 'http://localhost:3001/api';
  mostrarPantalla('pantalla-config');
});

document.getElementById('btn-guardar-config').addEventListener('click', async () => {
  const url = document.getElementById('config-api-url').value.trim();
  if (!url) { mostrarAlerta('Ingresa una URL válida', 'error'); return; }
  await enviarMensaje('SET_API_URL', { apiUrl: url });
  mostrarAlerta('✅ Configuración guardada');
  setTimeout(() => mostrarPantalla('pantalla-login'), 1200);
});

document.getElementById('btn-volver-config').addEventListener('click', () => {
  mostrarPantalla(pantallaActual === 'pantalla-config' ? 'pantalla-login' : pantallaActual);
});

// ─── NAVEGACIÓN A GENERADOR ───────────────────────────────────────────────────
document.getElementById('btn-generador').addEventListener('click', () => {
  mostrarPantalla('pantalla-generador');
  generarNuevaContrasena();
});

document.getElementById('btn-volver-generador').addEventListener('click', async () => {
  const session = await enviarMensaje('GET_SESSION');
  mostrarPantalla(session?.ok ? 'pantalla-principal' : 'pantalla-login');
});

const sliderLongitud = document.getElementById('longitud-slider');
const valorLongitud = document.getElementById('longitud-valor');
sliderLongitud.addEventListener('input', () => {
  valorLongitud.textContent = sliderLongitud.value;
  generarNuevaContrasena();
});

async function generarNuevaContrasena() {
  const longitud = parseInt(sliderLongitud.value);
  const res = await enviarMensaje('GENERATE_PASSWORD', { longitud });
  if (res?.ok) {
    document.getElementById('pass-generada').textContent = res.contrasena;
  } else {
    // Generador local como fallback
    const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()-_=+';
    let pass = '';
    for (let i = 0; i < longitud; i++) {
      pass += chars[Math.floor(Math.random() * chars.length)];
    }
    document.getElementById('pass-generada').textContent = pass;
  }
}

document.getElementById('btn-generar-nuevo').addEventListener('click', generarNuevaContrasena);

document.getElementById('btn-copiar-generada').addEventListener('click', async () => {
  const pass = document.getElementById('pass-generada').textContent;
  await navigator.clipboard.writeText(pass);
  mostrarAlerta('📋 Contraseña copiada');
});

// ─── INICIALIZAR POPUP ────────────────────────────────────────────────────────
(async function inicializar() {
  const session = await enviarMensaje('GET_SESSION');

  if (session?.ok && session?.session?.token) {
    await cargarBoveda();
  } else {
    mostrarPantalla('pantalla-login');
    // Enfocar campo de correo
    setTimeout(() => document.getElementById('login-correo').focus(), 100);
  }
})();
