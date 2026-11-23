const crypto = require('crypto');

const generarContrasena = (longitud = 16, opciones = { mayus: true, minus: true, numeros: true, simbolos: true }) => {
  const conjuntos = {
    mayus: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
    minus: 'abcdefghijklmnopqrstuvwxyz',
    numeros: '0123456789',
    simbolos: '!@#$%^&*()_+-=[]{}|;:,.<>?'
  };

  let alfabeto = '';
  if (opciones.mayus) alfabeto += conjuntos.mayus;
  if (opciones.minus) alfabeto += conjuntos.minus;
  if (opciones.numeros) alfabeto += conjuntos.numeros;
  if (opciones.simbolos) alfabeto += conjuntos.simbolos;

  if (!alfabeto) throw new Error('Selecciona al menos un tipo de carácter');

  const buffer = crypto.randomBytes(longitud);
  let contrasena = '';
  for (let i = 0; i < longitud; i++) {
    contrasena += alfabeto[buffer[i] % alfabeto.length];
  }
  return contrasena;
};

module.exports = { generarContrasena };