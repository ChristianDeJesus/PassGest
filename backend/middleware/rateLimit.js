// middleware/rateLimit.js
/**
 * Limitador de tasa en memoria simple para prevenir ataques de fuerza bruta en rutas de autenticación.
 */
const intentosPorIp = new Map();
const LIMITE_INTENTOS = 15;
const VENTANA_MS = 15 * 60 * 1000; // 15 minutos

function rateLimitAuth(req, res, next) {
  // Solo aplicar a peticiones POST (login y registro)
  if (req.method !== 'POST') return next();

  const ip = req.ip || req.connection.remoteAddress || '127.0.0.1';
  const ahora = Date.now();

  const registro = intentosPorIp.get(ip) || { conteo: 0, inicio: ahora };

  // Reiniciar ventana de tiempo
  if (ahora - registro.inicio > VENTANA_MS) {
    registro.conteo = 1;
    registro.inicio = ahora;
  } else {
    registro.conteo++;
  }

  intentosPorIp.set(ip, registro);

  if (registro.conteo > LIMITE_INTENTOS) {
    return res.status(429).json({
      ok: false,
      error: 'Demasiados intentos de acceso desde esta dirección IP. Intenta de nuevo en 15 minutos.'
    });
  }

  next();
}

module.exports = { rateLimitAuth };
