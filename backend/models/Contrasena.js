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
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
  collection: 'contrasenas' // Coincide exactamente con la colección en MongoDB Compass
});

// Índices para optimizar búsquedas por usuario y servicio
EsquemaContrasena.index({ usuarioId: 1, servicio: 1 });

// Compatibilidad con registros antiguos que utilizaban fechaCreacion / fechaActualizacion
EsquemaContrasena.virtual('fechaCreacion').get(function() {
  return this.createdAt;
});
EsquemaContrasena.virtual('fechaActualizacion').get(function() {
  return this.updatedAt;
});

// Se vincula explícitamente a la colección 'contrasenas'
module.exports = mongoose.model('Contrasena', EsquemaContrasena, 'contrasenas');
