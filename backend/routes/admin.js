// routes/admin.js
const express = require('express');
const { verificarToken } = require('../middleware/auth');
const Usuario = require('../models/Usuario');
const Contrasena = require('../models/Contrasena');
const { descifrar } = require('../services/encryptionService');
const router = express.Router();

// Middleware: Verificar que sea administrador
const verificarAdmin = async (req, res, next) => {
  try {
    const usuario = await Usuario.findById(req.usuarioId);
    if (!usuario || usuario.rol !== 'admin') {
      return res.status(403).json({ ok: false, error: 'Acceso restringido a administradores' });
    }
    next();
  } catch {
    return res.status(401).json({ ok: false, error: 'Token inválido' });
  }
};

// Rutas de administración protegidas por token y rol
router.use(verificarToken);
router.use(verificarAdmin);

// 📋 Ver todos los usuarios del sistema
router.get('/usuarios', async (req, res) => {
  try {
    const usuarios = await Usuario.find({}, '-contrasena').sort({ createdAt: -1 });
    
    const lista = [];
    for (const u of usuarios) {
      const cantidad = await Contrasena.countDocuments({ usuarioId: u._id });
      lista.push({
        _id: u._id,
        nombre: u.nombre,
        correo: u.correo,
        rol: u.rol,
        cantidadContrasenas: cantidad,
        createdAt: u.createdAt
      });
    }
    
    res.json({ ok: true, usuarios: lista });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message });
  }
});

// ➕ Crear nuevo usuario desde el panel
router.post('/usuarios', async (req, res) => {
  try {
    const { correo, nombre, contrasena, rol = 'usuario' } = req.body;
    
    if (!correo || !nombre || !contrasena) {
      return res.status(400).json({ ok: false, error: 'Todos los campos son obligatorios' });
    }

    const existe = await Usuario.findOne({ correo: correo.toLowerCase() });
    if (existe) {
      return res.status(400).json({ ok: false, error: 'El correo ya está registrado' });
    }
    
    const nuevo = new Usuario({ correo: correo.toLowerCase(), nombre, contrasena, rol });
    await nuevo.save();
    
    res.status(201).json({ 
      ok: true, 
      mensaje: 'Usuario creado exitosamente', 
      usuario: { _id: nuevo._id, nombre, correo: nuevo.correo, rol } 
    });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message });
  }
});

// 🔍 Ver cuentas/servicios de un usuario (Auditoría segura sin exponer secretos)
router.get('/usuarios/:id/contrasenas', async (req, res) => {
  try {
    const pertenece = await Usuario.findById(req.params.id);
    if (!pertenece) {
      return res.status(404).json({ ok: false, error: 'Usuario no encontrado' });
    }
    
    const datos = await Contrasena.find({ usuarioId: req.params.id }).sort({ servicio: 1 });
    
    // Mapeo seguro con retrocompatibilidad: servicio y usuario visibles, contraseña enmascarada
    const auditoria = datos.map(c => ({
      _id: c._id,
      servicio: c.servicio,
      usuario: c.usuario,
      nombre: c.servicio,
      correo: c.usuario,
      contrasena: '••••••••••••', // Protección de privacidad
      notas: c.notas,
      categoria: c.categoria,
      createdAt: c.createdAt
    }));

    res.json({ ok: true, contrasenas: auditoria });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message });
  }
});

// 📥 Exportar respaldo administrativo de una cuenta de usuario
router.get('/usuarios/:id/respaldo', async (req, res) => {
  try {
    const usuario = await Usuario.findById(req.params.id);
    if (!usuario) {
      return res.status(404).json({ ok: false, error: 'Usuario no encontrado' });
    }

    const items = await Contrasena.find({ usuarioId: req.params.id }).sort({ servicio: 1 });
    const boveda = items.map(c => ({
      servicio: c.servicio,
      usuario: c.usuario,
      contrasena: descifrar(c.contrasena),
      notas: c.notas || '',
      categoria: c.categoria || 'General',
      fechaCreacion: c.createdAt
    }));

    const respaldo = {
      app: 'PassGest',
      version: '2.1.0',
      tipo: 'respaldo_administrativo',
      fechaExportacion: new Date().toISOString(),
      cuenta: {
        id: usuario._id,
        nombre: usuario.nombre,
        correo: usuario.correo,
        rol: usuario.rol
      },
      total: boveda.length,
      boveda
    };

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="admin_backup_${usuario.correo.replace(/[^a-zA-Z0-9]/g, '_')}_${Date.now()}.json"`);
    res.json(respaldo);
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message });
  }
});

module.exports = router;
