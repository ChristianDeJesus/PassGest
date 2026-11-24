// content.js — Script inyectado en cada página web
// Detecta campos de contraseña y agrega botones de autocompletado de PassGest

(function () {
  'use strict';

  // Evitar doble inyección
  if (window.__passgestInyectado) return;
  window.__passgestInyectado = true;

  const ICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="16" height="16" fill="white"><path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z"/></svg>`;

  const ESTILO_BOTON = `
    position: absolute;
    right: 8px;
    top: 50%;
    transform: translateY(-50%);
    background: #2563eb;
    color: white;
    border: none;
    border-radius: 6px;
    padding: 4px 8px;
    cursor: pointer;
    font-size: 12px;
    font-family: system-ui, sans-serif;
    display: flex;
    align-items: center;
    gap: 4px;
    z-index: 999999;
    box-shadow: 0 2px 6px rgba(0,0,0,0.25);
    white-space: nowrap;
    transition: background 0.15s;
  `;

  const ESTILO_BOTON_HOVER = 'background: #1d4ed8';

  // ─── Verificar autenticación ──────────────────────────────────────────────
  async function estaAutenticado() {
    return new Promise(resolve => {
      chrome.runtime.sendMessage({ type: 'GET_SESSION' }, res => {
        resolve(res?.ok && res?.session?.token);
      });
    });
  }

  // ─── Obtener credenciales para el dominio actual ──────────────────────────
  function obtenerCredenciales(dominio) {
    return new Promise(resolve => {
      chrome.runtime.sendMessage({
        type: 'GET_CREDENTIALS_FOR_TAB',
        payload: { dominio }
      }, res => {
        resolve(res?.credenciales || []);
      });
    });
  }

  // ─── Crear tooltip/lista de selección de credenciales ────────────────────
  function crearListaCredenciales(credenciales, campoUsuario, campoPass, boton) {
    const existente = document.getElementById('passgest-lista');
    if (existente) existente.remove();

    const rect = boton.getBoundingClientRect();
    const lista = document.createElement('div');
    lista.id = 'passgest-lista';
    lista.style.cssText = `
      position: fixed;
      top: ${rect.bottom + window.scrollY + 4}px;
      left: ${rect.left + window.scrollX}px;
      background: white;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      box-shadow: 0 8px 24px rgba(0,0,0,0.15);
      z-index: 9999999;
      min-width: 240px;
      max-width: 320px;
      font-family: system-ui, -apple-system, sans-serif;
      overflow: hidden;
    `;

    const header = document.createElement('div');
    header.style.cssText = 'background: #2563eb; color: white; padding: 8px 12px; font-size: 12px; font-weight: 600; display: flex; align-items: center; gap: 6px;';
    header.innerHTML = `${ICON_SVG} PassGest — Selecciona una cuenta`;
    lista.appendChild(header);

    credenciales.forEach(cred => {
      const item = document.createElement('button');
      item.style.cssText = `
        display: block; width: 100%; text-align: left;
        padding: 10px 14px; border: none; background: none;
        cursor: pointer; border-bottom: 1px solid #f1f5f9;
        font-family: system-ui, sans-serif;
      `;
      item.innerHTML = `
        <div style="font-size:13px;font-weight:600;color:#0f172a;">${escapeHtml(cred.servicio)}</div>
        <div style="font-size:12px;color:#64748b;">${escapeHtml(cred.usuario)}</div>
      `;
      item.addEventListener('mouseover', () => item.style.background = '#f8fafc');
      item.addEventListener('mouseout', () => item.style.background = 'none');
      item.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        rellenarCampos(campoUsuario, campoPass, cred.usuario, cred.contrasena);
        lista.remove();
      });
      lista.appendChild(item);
    });

    document.body.appendChild(lista);

    // Cerrar al hacer clic fuera
    setTimeout(() => {
      document.addEventListener('click', function cerrar(e) {
        if (!lista.contains(e.target)) {
          lista.remove();
          document.removeEventListener('click', cerrar);
        }
      });
    }, 100);
  }

  // ─── Rellenar campos de usuario y contraseña ─────────────────────────────
  function rellenarCampos(campoUsuario, campoPass, usuario, contrasena) {
    if (campoUsuario) {
      setNativeValue(campoUsuario, usuario);
    }
    if (campoPass) {
      setNativeValue(campoPass, contrasena);
    }
    mostrarToast('✅ Autocompletado con PassGest');
  }

  // Simular entrada nativa para que React/Angular/Vue detecten el cambio
  function setNativeValue(elemento, valor) {
    const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
    if (nativeSetter) {
      nativeSetter.call(elemento, valor);
      elemento.dispatchEvent(new Event('input', { bubbles: true }));
      elemento.dispatchEvent(new Event('change', { bubbles: true }));
    } else {
      elemento.value = valor;
    }
  }

  // ─── Toast de confirmación ────────────────────────────────────────────────
  function mostrarToast(mensaje) {
    const existente = document.getElementById('passgest-toast');
    if (existente) existente.remove();

    const toast = document.createElement('div');
    toast.id = 'passgest-toast';
    toast.style.cssText = `
      position: fixed; bottom: 24px; right: 24px;
      background: #2563eb; color: white;
      padding: 12px 18px; border-radius: 10px;
      font-family: system-ui, sans-serif; font-size: 14px;
      z-index: 9999999; box-shadow: 0 4px 12px rgba(0,0,0,0.2);
      display: flex; align-items: center; gap: 8px;
      animation: passgestSlideIn 0.25s ease;
    `;
    toast.innerHTML = `${ICON_SVG} ${mensaje}`;

    // Animación CSS
    if (!document.getElementById('passgest-styles')) {
      const style = document.createElement('style');
      style.id = 'passgest-styles';
      style.textContent = `
        @keyframes passgestSlideIn {
          from { transform: translateX(100%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
      `;
      document.head.appendChild(style);
    }

    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
  }

  // ─── Escape HTML ──────────────────────────────────────────────────────────
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // ─── Buscar el campo de usuario/email asociado a un campo de contraseña ──
  function buscarCampoUsuario(campoPass) {
    const form = campoPass.closest('form');
    const contenedor = form || document;
    const inputs = contenedor.querySelectorAll('input');

    for (const input of inputs) {
      if (input === campoPass) break;
      const tipo = (input.type || '').toLowerCase();
      const nombre = `${input.name || ''} ${input.id || ''} ${input.placeholder || ''}`.toLowerCase();
      if (
        tipo === 'email' || tipo === 'text' ||
        nombre.includes('user') || nombre.includes('email') ||
        nombre.includes('correo') || nombre.includes('login')
      ) {
        return input;
      }
    }
    return null;
  }

  // ─── Captura de nuevas credenciales al enviar formulario ──────────────────
  function capturarEnvioFormulario(form) {
    if (form.__passgestCapturado) return;
    form.__passgestCapturado = true;

    form.addEventListener('submit', async () => {
      const passInput = form.querySelector('input[type="password"]');
      const userInput = buscarCampoUsuario(passInput);

      if (!passInput?.value || !userInput?.value) return;
      const dominio = window.location.hostname.replace(/^www\./, '');

      // Verificar si ya existe
      const credenciales = await obtenerCredenciales(dominio);
      const yaExiste = credenciales.some(c =>
        c.usuario === userInput.value && c.servicio.toLowerCase().includes(dominio)
      );
      if (yaExiste) return;

      // Preguntar si desea guardar
      const guardar = confirm(
        `🔐 PassGest detectó una contraseña para "${dominio}"\n\nUsuario: ${userInput.value}\n\n¿Deseas guardarla en tu bóveda PassGest?`
      );

      if (guardar) {
        chrome.runtime.sendMessage({
          type: 'SAVE_CREDENTIAL',
          payload: {
            servicio: dominio,
            usuario: userInput.value,
            contrasena: passInput.value,
            categoria: 'Web',
            notas: `Guardado automáticamente desde la extensión — ${window.location.hostname}`
          }
        }, res => {
          if (res?.ok) mostrarToast('✅ Guardado en PassGest');
        });
      }
    });
  }

  // ─── Inyectar botón en un campo de contraseña ────────────────────────────
  async function inyectarBoton(campoPass) {
    if (campoPass.__passgestBoton) return;
    campoPass.__passgestBoton = true;

    const autenticado = await estaAutenticado();
    if (!autenticado) return;

    const dominio = window.location.hostname.replace(/^www\./, '');
    const credenciales = await obtenerCredenciales(dominio);

    // Solo inyectar si hay credenciales para este sitio (o siempre si se prefiere)
    const wrapper = document.createElement('div');
    wrapper.style.cssText = 'position: relative; display: inline-block; width: 100%;';

    const parent = campoPass.parentNode;
    parent.insertBefore(wrapper, campoPass);
    wrapper.appendChild(campoPass);

    const boton = document.createElement('button');
    boton.type = 'button';
    boton.title = credenciales.length > 0
      ? `PassGest: ${credenciales.length} cuenta(s) disponible(s)`
      : 'PassGest: Autocompletar';
    boton.style.cssText = ESTILO_BOTON;
    boton.innerHTML = `${ICON_SVG} ${credenciales.length > 0 ? credenciales.length : '🔑'}`;

    boton.addEventListener('mouseover', () => boton.style.background = '#1d4ed8');
    boton.addEventListener('mouseout', () => boton.style.background = '#2563eb');

    boton.addEventListener('click', async (e) => {
      e.preventDefault();
      e.stopPropagation();

      const campoUsuario = buscarCampoUsuario(campoPass);
      const creds = await obtenerCredenciales(dominio);

      if (creds.length === 0) {
        mostrarToast('ℹ️ No hay cuentas guardadas para este sitio');
        return;
      }

      if (creds.length === 1) {
        rellenarCampos(campoUsuario, campoPass, creds[0].usuario, creds[0].contrasena);
      } else {
        crearListaCredenciales(creds, campoUsuario, campoPass, boton);
      }
    });

    wrapper.appendChild(boton);

    // Capturar envío del formulario
    const form = campoPass.closest('form');
    if (form) capturarEnvioFormulario(form);
  }

  // ─── Escuchar mensajes del Service Worker (autofill programático) ─────────
  chrome.runtime.onMessage.addListener((message) => {
    if (message.type === 'DO_AUTOFILL' && message.credencial) {
      const passInputs = document.querySelectorAll('input[type="password"]');
      if (passInputs.length > 0) {
        const passInput = passInputs[0];
        const userInput = buscarCampoUsuario(passInput);
        rellenarCampos(userInput, passInput, message.credencial.usuario, message.credencial.contrasena);
      }
    }
  });

  // ─── Observar campos de contraseña en el DOM (incluye SPAs) ──────────────
  function procesarCamposPass() {
    const campos = document.querySelectorAll('input[type="password"]:not([data-passgest])');
    campos.forEach(campo => {
      campo.setAttribute('data-passgest', 'true');
      inyectarBoton(campo);
    });
  }

  // Observador para detectar campos añadidos dinámicamente (React, Angular, Vue)
  const observer = new MutationObserver(() => procesarCamposPass());
  observer.observe(document.body, { childList: true, subtree: true });

  // Primera pasada
  procesarCamposPass();

})();
