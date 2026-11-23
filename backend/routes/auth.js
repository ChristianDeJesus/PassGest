// routes/auth.js
const express = require('express');
const jwt = require('jsonwebtoken');
const Usuario = require('../models/Usuario');
const router = express.Router();

const JWT_SECRET = process.env.JWT_SECRET || 'ClaveSecretaCambiarEnProduccion';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

// INICIO DE SESIÓN
router.post('/login', async (req, res) => {
  try {
    const { correo, contrasena } = req.body;

    if (!correo || !contrasena) {
      return res.status(400).json({ ok: false, error: 'Correo y contraseña son requeridos' });
    }

    const usuario = await Usuario.findOne({ correo: correo.toLowerCase().trim() });
    if (!usuario) {
      return res.status(401).json({ ok: false, error: 'Credenciales incorrectas' });
    }

    const contrasenaValida = await usuario.compararContrasena(contrasena);
    if (!contrasenaValida) {
      return res.status(401).json({ ok: false, error: 'Credenciales incorrectas' });
    }

    const token = jwt.sign(
      { id: usuario._id, rol: usuario.rol },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    res.json({
      ok: true,
      token,
      usuario: {
        id: usuario._id,
        _id: usuario._id,
        correo: usuario.correo,
        nombre: usuario.nombre,
        rol: usuario.rol
      }
    });
  } catch (error) {
    console.error('Error en login:', error);
    res.status(500).json({ ok: false, error: 'Error interno del servidor' });
  }
});

// REGISTRO DE NUEVO USUARIO
router.post('/registro', async (req, res) => {
  try {
    const { correo, nombre, contrasena, rol = 'usuario' } = req.body;

    if (!correo || !nombre || !contrasena) {
      return res.status(400).json({ ok: false, error: 'Todos los campos son obligatorios' });
    }

    if (contrasena.length < 6) {
      return res.status(400).json({ ok: false, error: 'La contraseña debe tener al menos 6 caracteres' });
    }

    const correoLimpio = correo.toLowerCase().trim();
    const existe = await Usuario.findOne({ correo: correoLimpio });
    if (existe) {
      return res.status(400).json({ ok: false, error: 'Este correo electrónico ya está registrado' });
    }

    const nuevoUsuario = new Usuario({
      correo: correoLimpio,
      nombre: nombre.trim(),
      contrasena,
      rol: rol === 'admin' ? 'admin' : 'usuario'
    });

    await nuevoUsuario.save();

    // Generamos el token para inicio de sesión inmediato
    const token = jwt.sign(
      { id: nuevoUsuario._id, rol: nuevoUsuario.rol },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    res.status(201).json({
      ok: true,
      mensaje: 'Usuario registrado exitosamente',
      token,
      usuario: {
        id: nuevoUsuario._id,
        _id: nuevoUsuario._id,
        correo: nuevoUsuario.correo,
        nombre: nuevoUsuario.nombre,
        rol: nuevoUsuario.rol
      }
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ ok: false, error: 'El correo electrónico ya está registrado' });
    }
    console.error('Error en registro:', error);
    res.status(500).json({ ok: false, error: 'Error interno del servidor' });
  }
});

module.exports = router;
