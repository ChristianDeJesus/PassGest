/**
 * Servicio de Sincronización en Tiempo Real mediante Server-Sent Events (SSE).
 * Permite que cualquier cambio (crear, editar, eliminar) en un dispositivo se
 * refleje inmediatamente en todos los demás dispositivos conectados del mismo usuario.
 */

// Mapa de conexiones activas: Map<usuarioId, Set<res>>
const clientesActivos = new Map();

/**
 * Registra una nueva conexión SSE para el usuario autenticado.
 * @param {string} usuarioId - ID del usuario.
 * @param {import('express').Request} req - Petición HTTP.
 * @param {import('express').Response} res - Respuesta HTTP en streaming.
 */
function conectarCliente(usuarioId, req, res) {
  // Encabezados HTTP requeridos para Server-Sent Events (SSE)
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
    'Access-Control-Allow-Origin': '*'
  });

  // Mensaje inicial de confirmación de conexión
  res.write(`data: ${JSON.stringify({ tipo: 'conectado', mensaje: 'Sincronización en tiempo real activa' })}\n\n`);

  // Agregar conexión al conjunto de clientes del usuario
  if (!clientesActivos.has(usuarioId)) {
    clientesActivos.set(usuarioId, new Set());
  }
  clientesActivos.get(usuarioId).add(res);

  // Intervalo de Heartbeat (latido) cada 25 segundos para evitar timeouts de red
  const latido = setInterval(() => {
    res.write(': keep-alive\n\n');
  }, 25000);

  // Limpieza al cerrar la conexión
  req.on('close', () => {
    clearInterval(latido);
    const conjunto = clientesActivos.get(usuarioId);
    if (conjunto) {
      conjunto.delete(res);
      if (conjunto.size === 0) {
        clientesActivos.delete(usuarioId);
      }
    }
  });
}

/**
 * Emite un evento en tiempo real a todas las sesiones activas del usuario.
 * @param {string} usuarioId - ID del usuario.
 * @param {object} payload - Información del evento (acción, timestamp, etc.).
 */
function notificarCambio(usuarioId, payload = {}) {
  const idStr = String(usuarioId);
  const conjunto = clientesActivos.get(idStr);

  if (conjunto && conjunto.size > 0) {
    const mensaje = `data: ${JSON.stringify({
      ...payload,
      timestamp: new Date().toISOString()
    })}\n\n`;

    conjunto.forEach(res => {
      try {
        res.write(mensaje);
      } catch (err) {
        console.warn('⚠️ Error al enviar evento SSE a cliente:', err.message);
      }
    });
  }
}

module.exports = {
  conectarCliente,
  notificarCambio
};
