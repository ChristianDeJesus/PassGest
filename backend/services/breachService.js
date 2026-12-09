const crypto = require('crypto');

const HIBP_RANGE_URL = 'https://api.pwnedpasswords.com/range/';

/**
 * Consulta Have I Been Pwned usando k-Anonymity (solo envía los primeros 5 chars del hash SHA-1).
 * Nunca envía la contraseña en texto claro ni el hash completo.
 */
async function verificarContrasenaFiltrada(contrasena) {
  if (!contrasena || typeof contrasena !== 'string') {
    return { filtrada: false, exposiciones: 0 };
  }

  const sha1 = crypto
    .createHash('sha1')
    .update(contrasena, 'utf8')
    .digest('hex')
    .toUpperCase();

  const prefijo = sha1.slice(0, 5);
  const sufijo = sha1.slice(5);

  const respuesta = await fetch(`${HIBP_RANGE_URL}${prefijo}`, {
    headers: {
      'Add-Padding': 'true',
      'User-Agent': 'PassGest-Security-Audit'
    },
    signal: AbortSignal.timeout(6000)
  });

  if (!respuesta.ok) {
    throw new Error(`Error al consultar HIBP (${respuesta.status})`);
  }

  const texto = await respuesta.text();
  const lineas = texto.split(/\r?\n/);

  for (const linea of lineas) {
    const [hashSufijo, conteoStr] = linea.split(':');
    if (hashSufijo && hashSufijo.trim().toUpperCase() === sufijo) {
      const exposiciones = parseInt(conteoStr, 10) || 0;
      return { filtrada: exposiciones > 0, exposiciones };
    }
  }

  return { filtrada: false, exposiciones: 0 };
}

/**
 * Audita una lista de credenciales descifradas reutilizando resultados de claves repetidas.
 */
async function auditarListaFiltraciones(credencialesDescifradas) {
  const unicas = [...new Set(credencialesDescifradas.map(c => c.contrasena).filter(Boolean))];
  const resultadosPorClave = new Map();

  // Procesar en lotes de 5 para no saturar la API pública
  for (let i = 0; i < unicas.length; i += 5) {
    const lote = unicas.slice(i, i + 5);
    const respuestas = await Promise.all(
      lote.map(async clave => ({
        clave,
        resultado: await verificarContrasenaFiltrada(clave)
      }))
    );
    respuestas.forEach(({ clave, resultado }) => {
      resultadosPorClave.set(clave, resultado);
    });
  }

  const detalles = credencialesDescifradas.map(c => {
    const res = resultadosPorClave.get(c.contrasena) || { filtrada: false, exposiciones: 0 };
    return {
      _id: c._id,
      servicio: c.servicio,
      usuario: c.usuario,
      filtrada: res.filtrada,
      exposiciones: res.exposiciones
    };
  });

  const totalFiltradas = detalles.filter(d => d.filtrada).length;
  return {
    totalAnalizadas: detalles.length,
    totalFiltradas,
    detalles
  };
}

module.exports = {
  verificarContrasenaFiltrada,
  auditarListaFiltraciones
};
