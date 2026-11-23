// models/Usuario.js
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const EsquemaUsuario = new mongoose.Schema({
  correo: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  nombre: {
    type: String,
    required: true,
    trim: true
  },
  contrasena: {
    type: String,
    required: true
  },
  rol: {
    type: String,
    enum: ['usuario', 'admin'],
    default: 'usuario'
  },
  mfaHabilitado: {
    type: Boolean,
    default: false
  },
  mfaSecret: {
    type: String,
    default: null
  },
  ultimoAcceso: {
    type: Date,
    default: Date.now
  }
}, { 
  timestamps: true,
  collection: 'usuarios'
});

// Encriptar contraseña antes de guardar con bcrypt
EsquemaUsuario.pre('save', async function (siguiente) {
  if (!this.isModified('contrasena')) return siguiente();
  this.contrasena = await bcrypt.hash(this.contrasena, 10);
  siguiente();
});

// Método para comparar contraseñas
EsquemaUsuario.methods.compararContrasena = async function (textoPlano) {
  return await bcrypt.compare(textoPlano, this.contrasena);
};

module.exports = mongoose.model('Usuario', EsquemaUsuario, 'usuarios');
