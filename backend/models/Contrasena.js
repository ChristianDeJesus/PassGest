// models/Contrasena.js
const mongoose = require('mongoose');

const EsquemaContrasena = new mongoose.Schema({
  usuarioId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Usuario',
    required: true,
    index: true
  },
  servicio: {
    type: String,
    required: [true, 'El nombre del servicio o sitio es obligatorio'],
    trim: true
  },
  usuario: {
    type: String,
    required: [true, 'El usuario o correo es obligatorio'],
    trim: true
  },
  contrasena: {
    type: String,
    required: [true, 'La contraseña es obligatoria']
  },
  notas: {
    type: String,
    default: '',
    trim: true
  },
  categoria: {
    type: String,
    default: 'General',
    trim: true
  }
}, { 
  timestamps: true 
});

module.exports = mongoose.model('Contrasena', EsquemaContrasena);
