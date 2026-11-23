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
  }
}, { 
  timestamps: true,
  collection: 'usuarios' // Coincide exactamente con la colección en MongoDB Compass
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

// Se vincula explícitamente a la colección 'usuarios'
module.exports = mongoose.model('Usuario', EsquemaUsuario, 'usuarios');
