// background.js — Service Worker de PassGest (Manifest V3)
// Gestiona token JWT, comunicación con API y estado de la extensión

const CONFIG_KEY = 'passgest_config';
const SESSION_KEY = 'passgest_session';

// ─── Configuración por defecto ───────────────────────────────────────────────
const CONFIG_DEFAULT = {
  apiUrl: 'http://localhost:3001/api'
};

// ─── Helpers de almacenamiento ───────────────────────────────────────────────
async function getConfig() {
  const data = await chrome.storage.local.get(CONFIG_KEY);
  return { ...CONFIG_DEFAULT, ...(data[CONFIG_KEY] || {}) };
}

async function getSession() {
  const data = await chrome.storage.local.get(SESSION_KEY);
  return data[SESSION_KEY] || null;
}

async function setSession(session) {
  await chrome.storage.local.set({ [SESSION_KEY]: session });
}

async function clearSession() {
  await chrome.storage.local.remove(SESSION_KEY);
}

// ─── Llamada a la API ────────────────────────────────────────────────────────
async function apiCall(endpoint, method = 'GET', body = null, token = null) {
  const config = await getConfig();
  const url = `${config.apiUrl}${endpoint}`;
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const opts = { method, headers };
  if (body) opts.body = JSON.stringify(body);

  const res = await fetch(url, opts);
  const json = await res.json();
  return { status: res.status, data: json };
}

// ─── Buscar credenciales para un dominio ─────────────────────────────────────
async function buscarCredencialesParaDominio(dominio) {
  const session = await getSession();
  if (!session?.token) return [];

  const { data } = await apiCall('/passwords', 'GET', null, session.token);
  const lista = data?.datos || data?.contrasenas;
  if (!data?.ok || !Array.isArray(lista)) return [];

  const dominioLimpio = dominio.replace(/^www\./, '').toLowerCase();
  return lista.filter(c => {
    const servicio = (c.servicio || '').toLowerCase();
    return servicio.includes(dominioLimpio) || dominioLimpio.includes(servicio);
  });
}

// ─── Actualizar badge con número de credenciales para la pestaña activa ──────
async function actualizarBadge(tabId, dominio) {
  const session = await getSession();
  if (!session?.token) {
    await chrome.action.setBadgeText({ text: '', tabId });
    return;
  }

  const matches = await buscarCredencialesParaDominio(dominio);
  if (matches.length > 0) {
    await chrome.action.setBadgeText({ text: String(matches.length), tabId });
    await chrome.action.setBadgeBackgroundColor({ color: '#2563eb', tabId });
  } else {
    await chrome.action.setBadgeText({ text: '', tabId });
  }
}

// ─── Escuchar cambios de pestaña para actualizar badge ───────────────────────
chrome.tabs.onActivated.addListener(async ({ tabId }) => {
  try {
    const tab = await chrome.tabs.get(tabId);
    if (tab?.url) {
      const url = new URL(tab.url);
      await actualizarBadge(tabId, url.hostname);
    }
  } catch {}
});

chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab?.url) {
    try {
      const url = new URL(tab.url);
      await actualizarBadge(tabId, url.hostname);
    } catch {}
  }
});

// ─── Mensajes desde popup y content script ───────────────────────────────────
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  handleMessage(message, sender).then(sendResponse).catch(err => {
    sendResponse({ ok: false, error: err.message });
  });
  return true; // Mantener canal abierto para respuesta asíncrona
});

async function handleMessage(message, sender) {
  const { type, payload } = message;

  switch (type) {

    case 'LOGIN': {
      const { correo, contrasena, codigo2fa } = payload;
      const body = { correo, contrasena };
      if (codigo2fa) body.codigo2fa = codigo2fa;
      const { data } = await apiCall('/auth/login', 'POST', body);
      if (data?.ok) {
        await setSession({
          token: data.token,
          usuario: data.usuario
        });
      }
      return data;
    }

    case 'LOGOUT': {
      await clearSession();
      return { ok: true };
    }

    case 'GET_SESSION': {
      const session = await getSession();
      return { ok: !!session, session };
    }

    case 'GET_CONFIG': {
      const config = await getConfig();
      return { ok: true, config };
    }

    case 'SET_API_URL': {
      await chrome.storage.local.set({
        [CONFIG_KEY]: { apiUrl: payload.apiUrl.trim().replace(/\/+$/, '') }
      });
      return { ok: true };
    }

    case 'GET_CREDENTIALS_FOR_TAB': {
      const { dominio } = payload;
      const credenciales = await buscarCredencialesParaDominio(dominio);
      return { ok: true, credenciales };
    }

    case 'GET_ALL_CREDENTIALS': {
      const session = await getSession();
      if (!session?.token) return { ok: false, error: 'No autenticado' };
      const { data } = await apiCall('/passwords', 'GET', null, session.token);
      return data;
    }

    case 'SAVE_CREDENTIAL': {
      const session = await getSession();
      if (!session?.token) return { ok: false, error: 'No autenticado' };
      const { data } = await apiCall('/passwords', 'POST', payload, session.token);
      return data;
    }

    case 'GENERATE_PASSWORD': {
      const session = await getSession();
      if (!session?.token) return { ok: false, error: 'No autenticado' };
      const { data } = await apiCall('/passwords/generar', 'POST', { longitud: payload.longitud || 20 }, session.token);
      return data;
    }

    case 'AUTOFILL': {
      // El content script solicita rellenar campos
      const { tabId, credencial } = payload;
      await chrome.tabs.sendMessage(tabId, {
        type: 'DO_AUTOFILL',
        credencial
      });
      return { ok: true };
    }

    default:
      return { ok: false, error: `Tipo de mensaje desconocido: ${type}` };
  }
}
