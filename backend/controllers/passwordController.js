const Contrasena = require('../models/Contrasena');
const { cifrar, descifrar } = require('../services/encryptionService');
const { generarContrasena } = require('../services/generadorServicio');

/**
 * Crear nueva contraseña asociada al usuario autenticado
 */
const crear = async (req, res) => {
  try {
    const { servicio, nombre, usuario, correo, contrasena, notas = '', categoria = 'General' } = req.body;

    const nombreServicio = servicio || nombre;
    const nombreUsuario = usuario || correo;

    if (!nombreServicio || !nombreUsuario || !contrasena) {
      return res.status(400).json({ 
        ok: false, 
        error: 'Los campos servicio, usuario y contraseña son obligatorios' 
      });
    }

    // Cifrar la contraseña antes de guardarla
    const contrasenaCifrada = cifrar(contrasena);

    const nueva = new Contrasena({
      usuarioId: req.usuarioId,
      servicio: nombreServicio,
      usuario: nombreUsuario,
      contrasena: contrasenaCifrada,
      notas,
      categoria
    });

    await nueva.save();

    res.status(201).json({
      ok: true,
      mensaje: 'Contraseña guardada y cifrada correctamente',
      datos: {
        _id: nueva._id,
        servicio: nueva.servicio,
        usuario: nueva.usuario,
        notas: nueva.notas,
        categoria: nueva.categoria,
        createdAt: nueva.createdAt
      }
    });
  } catch (err) {
    console.error('Error al crear contraseña:', err);
    res.status(500).json({ ok: false, error: err.message });
  }
};

/**
 * Obtener todas las contraseñas del usuario autenticado (descifradas en memoria)
 */
const obtenerTodas = async (req, res) => {
  try {
    const lista = await Contrasena.find({ usuarioId: req.usuarioId }).sort({ servicio: 1 });

    const resultado = lista.map(item => ({
      _id: item._id,
      servicio: item.servicio,
      usuario: item.usuario,
      // Retrocompatibilidad con clientes anteriores que lean 'nombre' o 'correo':
      nombre: item.servicio,
      correo: item.usuario,
      contrasena: descifrar(item.contrasena),
      notas: item.notas,
      categoria: item.categoria,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt
    }));

    res.json({ ok: true, datos: resultado });
  } catch (err) {
    console.error('Error al obtener contraseñas:', err);
    res.status(500).json({ ok: false, error: err.message });
  }
};

/**
 * Obtener una contraseña por ID
 */
const obtenerPorId = async (req, res) => {
  try {
    const item = await Contrasena.findOne({ _id: req.params.id, usuarioId: req.usuarioId });
    if (!item) {
      return res.status(404).json({ ok: false, error: 'Contraseña no encontrada' });
    }

    res.json({
      ok: true,
      datos: {
        _id: item._id,
        servicio: item.servicio,
        usuario: item.usuario,
        nombre: item.servicio,
        correo: item.usuario,
        contrasena: descifrar(item.contrasena),
        notas: item.notas,
        categoria: item.categoria,
        createdAt: item.createdAt,
        updatedAt: item.updatedAt
      }
    });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
};

/**
 * Actualizar una contraseña existente
 */
const actualizar = async (req, res) => {
  try {
    const { servicio, nombre, usuario, correo, contrasena, notas, categoria } = req.body;

    const datosActualizados = {};
    if (servicio || nombre) datosActualizados.servicio = servicio || nombre;
    if (usuario || correo) datosActualizados.usuario = usuario || correo;
    if (notas !== undefined) datosActualizados.notas = notas;
    if (categoria !== undefined) datosActualizados.categoria = categoria;

    // Si se envía una contraseña nueva, la ciframos
    if (contrasena) {
      datosActualizados.contrasena = cifrar(contrasena);
    }

    const item = await Contrasena.findOneAndUpdate(
      { _id: req.params.id, usuarioId: req.usuarioId },
      { $set: datosActualizados },
      { new: true, runValidators: true }
    );

    if (!item) {
      return res.status(404).json({ ok: false, error: 'Contraseña no encontrada o no autorizada' });
    }

    res.json({
      ok: true,
      mensaje: 'Contraseña actualizada correctamente',
      datos: {
        _id: item._id,
        servicio: item.servicio,
        usuario: item.usuario,
        notas: item.notas,
        categoria: item.categoria,
        updatedAt: item.updatedAt
      }
    });
  } catch (err) {
    console.error('Error al actualizar contraseña:', err);
    res.status(500).json({ ok: false, error: err.message });
  }
};

/**
 * Eliminar una contraseña
 */
const eliminar = async (req, res) => {
  try {
    const item = await Contrasena.findOneAndDelete({ 
      _id: req.params.id, 
      usuarioId: req.usuarioId 
    });

    if (!item) {
      return res.status(404).json({ ok: false, error: 'Contraseña no encontrada o no autorizada' });
    }

    res.json({ ok: true, mensaje: 'Contraseña eliminada correctamente' });
  } catch (err) {
    console.error('Error al eliminar contraseña:', err);
    res.status(500).json({ ok: false, error: err.message });
  }
};

/**
 * Generar una contraseña aleatoria y segura
 */
const generar = (req, res) => {
  try {
    const { longitud = 16, mayus = true, minus = true, numeros = true, simbolos = true } = req.body || {};
    const pass = generarContrasena(Number(longitud), { mayus, minus, numeros, simbolos });
    res.json({ ok: true, contrasena: pass });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
};

module.exports = {
  crear,
  obtenerTodas,
  obtenerPorId,
  actualizar,
  eliminar,
  generar
};
