const speakeasy = require('speakeasy');
const qrcode = require('qrcode');

/**
 * Genera un nuevo secreto TOTP para el usuario y su respectivo código QR en formato Data URL.
 * @param {string} correo - Correo del usuario para identificar la entrada en Google Authenticator / Authy.
 * @returns {Promise<{ secreto: string, otpauthUrl: string, qrDataUrl: string }>}
 */
const generarSecreto = async (correo) => {
  const secret = speakeasy.generateSecret({
    name: `PassGest (${correo})`,
    issuer: 'PassGest'
  });

  const qrDataUrl = await qrcode.toDataURL(secret.otpauth_url);

  return {
    secreto: secret.base32,
    otpauthUrl: secret.otpauth_url,
    qrDataUrl
  };
};

/**
 * Verifica un código TOTP de 6 dígitos con ventana de tolerancia.
 * @param {string} secretoBase32 - Secreto TOTP del usuario en base32.
 * @param {string} token - Código de 6 dígitos ingresado por el usuario.
 * @returns {boolean} True si el código es válido.
 */
const verificarToken = (secretoBase32, token) => {
  if (!secretoBase32 || !token) return false;

  return speakeasy.totp.verify({
    secret: secretoBase32,
    encoding: 'base32',
    token: token.trim(),
    window: 1 // Permite +/- 30 segundos de diferencia de reloj
  });
};

module.exports = {
  generarSecreto,
  verificarToken
};
