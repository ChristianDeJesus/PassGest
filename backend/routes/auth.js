// routes/auth.js
const express = require('express');
const jwt = require('jsonwebtoken');
const Usuario = require('../models/Usuario');
const Contrasena = require('../models/Contrasena');
const { verificarToken } = require('../middleware/auth');
const { generarSecreto, verificarToken: verificarTOTP } = require('../services/mfaService');
const router = express.Router();

const JWT_SECRET = process.env.JWT_SECRET || 'ClaveSecretaCambiarEnProduccion';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

// ==============================================================================
// 1. INICIO DE SESIÓN (Con soporte para 2FA / TOTP)
// ==============================================================================
router.post('/login', async (req, res) => {
  try {
    const { correo, contrasena, codigo2fa } = req.body;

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

    // Si el usuario tiene 2FA habilitado y no envió el código, solicitarlo
    if (usuario.mfaHabilitado) {
      if (!codigo2fa) {
        return res.json({
          ok: true,
          requiere2FA: true,
          mensaje: 'Se requiere código de verificación de 6 dígitos (Google Authenticator / Authy)'
        });
      }

      // Validar el código TOTP ingresado
      const codigoValido = verificarTOTP(usuario.mfaSecret, codigo2fa);
      if (!codigoValido) {
        return res.status(401).json({ 
          ok: false, 
          error: 'Código 2FA incorrecto o expirado. Revisa tu aplicación de autenticación.' 
        });
      }
    }

    // Registrar último acceso
    usuario.ultimoAcceso = new Date();
    await usuario.save();

    // Generar token JWT oficial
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
        rol: usuario.rol,
        mfaHabilitado: Boolean(usuario.mfaHabilitado),
        createdAt: usuario.createdAt
      }
    });
  } catch (error) {
    console.error('Error en login:', error);
    res.status(500).json({ ok: false, error: 'Error interno del servidor' });
  }
});

// ==============================================================================
// 2. REGISTRO DE NUEVO USUARIO
// ==============================================================================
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
        rol: nuevoUsuario.rol,
        mfaHabilitado: false,
        createdAt: nuevoUsuario.createdAt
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

// ==============================================================================
// 3. PERFIL DE CUENTA ÚNICA (Rutas Protegidas)
// ==============================================================================

// Obtener datos del perfil de la cuenta
router.get('/perfil', verificarToken, async (req, res) => {
  try {
    const usuario = await Usuario.findById(req.usuarioId, '-contrasena -mfaSecret');
    if (!usuario) {
      return res.status(404).json({ ok: false, error: 'Usuario no encontrado' });
    }

    const totalContrasenas = await Contrasena.countDocuments({ usuarioId: usuario._id });

    res.json({
      ok: true,
      usuario: {
        _id: usuario._id,
        nombre: usuario.nombre,
        correo: usuario.correo,
        rol: usuario.rol,
        mfaHabilitado: Boolean(usuario.mfaHabilitado),
        ultimoAcceso: usuario.ultimoAcceso,
        createdAt: usuario.createdAt,
        totalContrasenas
      }
    });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message });
  }
});

// Actualizar información básica del perfil (nombre)
router.put('/perfil', verificarToken, async (req, res) => {
  try {
    const { nombre } = req.body;
    if (!nombre || !nombre.trim()) {
      return res.status(400).json({ ok: false, error: 'El nombre es requerido' });
    }

    const usuario = await Usuario.findByIdAndUpdate(
      req.usuarioId,
      { $set: { nombre: nombre.trim() } },
      { new: true, runValidators: true }
    ).select('-contrasena -mfaSecret');

    res.json({ ok: true, mensaje: 'Perfil actualizado correctamente', usuario });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message });
  }
});

// Cambiar contraseña maestra de la cuenta
router.put('/cambiar-contrasena', verificarToken, async (req, res) => {
  try {
    const { contrasenaActual, contrasenaNueva } = req.body;

    if (!contrasenaActual || !contrasenaNueva) {
      return res.status(400).json({ ok: false, error: 'Debes ingresar tu contraseña actual y la nueva' });
    }

    if (contrasenaNueva.length < 6) {
      return res.status(400).json({ ok: false, error: 'La nueva contraseña debe tener al menos 6 caracteres' });
    }

    const usuario = await Usuario.findById(req.usuarioId);
    if (!usuario) {
      return res.status(404).json({ ok: false, error: 'Usuario no encontrado' });
    }

    const valida = await usuario.compararContrasena(contrasenaActual);
    if (!valida) {
      return res.status(400).json({ ok: false, error: 'La contraseña actual es incorrecta' });
    }

    usuario.contrasena = contrasenaNueva; // Pre-save hook hasheará con bcrypt
    await usuario.save();

    res.json({ ok: true, mensaje: 'Contraseña maestra actualizada exitosamente' });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message });
  }
});

// ==============================================================================
// 4. GESTIÓN DE AUTENTICACIÓN EN DOS PASOS (2FA / TOTP)
// ==============================================================================

// Generar código QR y secreto temporal para configurar 2FA
router.post('/2fa/generar', verificarToken, async (req, res) => {
  try {
    const usuario = await Usuario.findById(req.usuarioId);
    if (!usuario) return res.status(404).json({ ok: false, error: 'Usuario no encontrado' });

    const datos2FA = await generarSecreto(usuario.correo);

    res.json({
      ok: true,
      qrDataUrl: datos2FA.qrDataUrl,
      secretoTemporal: datos2FA.secreto,
      mensaje: 'Escanea el código QR con Google Authenticator o Authy'
    });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message });
  }
});

// Verificar y activar 2FA de forma definitiva
router.post('/2fa/activar', verificarToken, async (req, res) => {
  try {
    const { token2FA, secretoTemporal } = req.body;

    if (!token2FA || !secretoTemporal) {
      return res.status(400).json({ ok: false, error: 'Se requiere el código de 6 dígitos y el secreto temporal' });
    }

    const esValido = verificarTOTP(secretoTemporal, token2FA);
    if (!esValido) {
      return res.status(400).json({ ok: false, error: 'Código 2FA incorrecto o expirado' });
    }

    await Usuario.findByIdAndUpdate(req.usuarioId, {
      $set: {
        mfaHabilitado: true,
        mfaSecret: secretoTemporal
      }
    });

    res.json({
      ok: true,
      mensaje: '✅ Autenticación de Dos Factores (2FA) activada con éxito'
    });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message });
  }
});

// Desactivar 2FA (Requiere contraseña maestra para seguridad)
router.post('/2fa/desactivar', verificarToken, async (req, res) => {
  try {
    const { contrasena } = req.body;

    if (!contrasena) {
      return res.status(400).json({ ok: false, error: 'Ingresa tu contraseña para confirmar' });
    }

    const usuario = await Usuario.findById(req.usuarioId);
    const valida = await usuario.compararContrasena(contrasena);
    if (!valida) {
      return res.status(401).json({ ok: false, error: 'Contraseña incorrecta' });
    }

    usuario.mfaHabilitado = false;
    usuario.mfaSecret = null;
    await usuario.save();

    res.json({ ok: true, mensaje: 'Autenticación de Dos Factores (2FA) desactivada' });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message });
  }
});

module.exports = router;
