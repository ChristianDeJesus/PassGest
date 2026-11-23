const crypto = require('crypto');

/**
 * Obtiene la clave de cifrado desde las variables de entorno o genera una de respaldo consistente.
 * Requiere 32 bytes para AES-256-GCM.
 */
function obtenerClave() {
  const clave = process.env.ENCRYPTION_KEY;
  if (!clave) {
    throw new Error('❌ ENCRYPTION_KEY no está definida en las variables de entorno (.env)');
  }
  
  if (clave.length === 32) {
    return Buffer.from(clave, 'utf8');
  }
  
  if (clave.length === 64) {
    return Buffer.from(clave, 'hex');
  }

  // Si la clave tiene otra longitud, derivamos una de 32 bytes de forma determinista usando SHA-256
  return crypto.createHash('sha256').update(clave).digest();
}

/**
 * Cifra un texto plano utilizando AES-256-GCM.
 * @param {string} texto - Texto plano a cifrar.
 * @returns {string} Cadena en formato "iv:cifrado:authTag" en hexadecimal.
 */
const cifrar = (texto) => {
  if (typeof texto !== 'string') {
    texto = String(texto || '');
  }
  
  const key = obtenerClave();
  const iv = crypto.randomBytes(12); // 12 bytes recomendado para GCM
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  
  let cifrado = cipher.update(texto, 'utf8', 'hex');
  cifrado += cipher.final('hex');
  const tag = cipher.getAuthTag().toString('hex');
  
  return `${iv.toString('hex')}:${cifrado}:${tag}`;
};

/**
 * Descifra una cadena cifrada con AES-256-GCM.
 * Si el texto no está cifrado (por datos heredados o anteriores), devuelve el texto original de forma segura.
 * @param {string} textoCifrado - Cadena en formato "iv:cifrado:authTag".
 * @returns {string} Texto plano original.
 */
const descifrar = (textoCifrado) => {
  if (!textoCifrado || typeof textoCifrado !== 'string') return '';
  
  const partes = textoCifrado.split(':');
  // Si no tiene el formato iv:cifrado:tag (3 partes), se trata de un registro previo sin cifrar
  if (partes.length !== 3) {
    return textoCifrado;
  }

  const [ivHex, dataHex, tagHex] = partes;
  
  try {
    const key = obtenerClave();
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(ivHex, 'hex'));
    decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
    let descifrado = decipher.update(dataHex, 'hex', 'utf8');
    descifrado += decipher.final('utf8');
    return descifrado;
  } catch (error) {
    console.error('⚠️ Error al descifrar registro:', error.message);
    return '*** Error al descifrar ***';
  }
};

module.exports = { cifrar, descifrar };
