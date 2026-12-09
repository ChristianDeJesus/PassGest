const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');

process.env.ENCRYPTION_KEY = 'ClaveDePruebaSegura32BytesExact!';

const { cifrar, descifrar } = require('../services/encryptionService');
const { generarContrasena } = require('../services/generadorServicio');
const { verificarContrasenaFiltrada, auditarListaFiltraciones } = require('../services/breachService');

describe('Servicio de Cifrado AES-256-GCM', () => {
  it('cifra y descifra una contraseña correctamente con IV único', () => {
    const secreto = 'PassGest#2026!SuperSegura';
    const cifrado1 = cifrar(secreto);
    const cifrado2 = cifrar(secreto);

    assert.notEqual(cifrado1, secreto);
    assert.notEqual(cifrado1, cifrado2);
    assert.equal(cifrado1.split(':').length, 3);
    assert.equal(descifrar(cifrado1), secreto);
    assert.equal(descifrar(cifrado2), secreto);
  });

  it('mantiene compatibilidad con registros heredados en texto plano', () => {
    assert.equal(descifrar('textoPlanoHeredado'), 'textoPlanoHeredado');
  });
});

describe('Generador Criptográfico de Contraseñas', () => {
  it('genera contraseñas de la longitud solicitada', () => {
    const clave = generarContrasena(24);
    assert.equal(clave.length, 24);
  });
});

describe('Monitor de Filtraciones HIBP (k-Anonymity)', () => {
  it('envía únicamente los primeros 5 caracteres SHA-1 y detecta coincidencias', async () => {
    const clavePrueba = '123456';
    const sha1 = crypto.createHash('sha1').update(clavePrueba, 'utf8').digest('hex').toUpperCase();
    const prefijo = sha1.slice(0, 5);
    const sufijo = sha1.slice(5);

    const fetchOriginal = global.fetch;
    let urlLlamada = '';

    global.fetch = async (url) => {
      urlLlamada = url;
      return {
        ok: true,
        text: async () => `00000000000000000000000000000000000:2\r\n${sufijo}:4200000\r\n`
      };
    };

    try {
      const resultado = await verificarContrasenaFiltrada(clavePrueba);
      assert.ok(urlLlamada.endsWith(`/${prefijo}`));
      assert.equal(resultado.filtrada, true);
      assert.equal(resultado.exposiciones, 4200000);

      const auditoria = await auditarListaFiltraciones([
        { _id: '1', servicio: 'Prueba', usuario: 'user@test.com', contrasena: clavePrueba }
      ]);
      assert.equal(auditoria.totalAnalizadas, 1);
      assert.equal(auditoria.totalFiltradas, 1);
    } finally {
      global.fetch = fetchOriginal;
    }
  });
});
