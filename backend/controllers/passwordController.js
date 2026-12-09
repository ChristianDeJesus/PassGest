const Contrasena = require('../models/Contrasena');
const Usuario = require('../models/Usuario');
const { cifrar, descifrar } = require('../services/encryptionService');
const { generarContrasena } = require('../services/generadorServicio');
const { notificarCambio } = require('../services/syncService');
const { verificarContrasenaFiltrada, auditarListaFiltraciones } = require('../services/breachService');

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

    // Notificar a todos los dispositivos del usuario en tiempo real
    notificarCambio(req.usuarioId, { accion: 'crear', id: nueva._id, servicio: nueva.servicio });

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

    // Notificar cambio en tiempo real
    notificarCambio(req.usuarioId, { accion: 'actualizar', id: item._id, servicio: item.servicio });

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

    // Notificar eliminación en tiempo real
    notificarCambio(req.usuarioId, { accion: 'eliminar', id: req.params.id });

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

/**
 * Auditoría de salud de contraseñas de la cuenta única
 */
const auditarSalud = async (req, res) => {
  try {
    const lista = await Contrasena.find({ usuarioId: req.usuarioId });
    const conteoContrasenas = {};
    let debiles = 0;
    let fuertes = 0;

    const detalles = lista.map(c => {
      const pass = descifrar(c.contrasena);
      conteoContrasenas[pass] = (conteoContrasenas[pass] || 0) + 1;

      const tieneNumero = /\d/.test(pass);
      const tieneSimbolo = /[!@#$%^&*()_+\-=[\]{}|;:,.<>?]/.test(pass);
      const tieneMayus = /[A-Z]/.test(pass);
      const esLargo = pass.length >= 10;

      let nivel = 'Media';
      if (pass.length < 8 || (!tieneNumero && !tieneSimbolo)) {
        nivel = 'Débil';
        debiles++;
      } else if (esLargo && tieneNumero && tieneSimbolo && tieneMayus) {
        nivel = 'Fuerte';
        fuertes++;
      }

      return {
        _id: c._id,
        servicio: c.servicio,
        usuario: c.usuario,
        longitud: pass.length,
        nivel
      };
    });

    let reutilizadas = 0;
    Object.values(conteoContrasenas).forEach(cant => {
      if (cant > 1) reutilizadas += cant;
    });

    const total = lista.length;
    let puntaje = 100;
    if (total > 0) {
      puntaje = Math.max(0, Math.round(((fuertes * 1) + ((total - debiles - fuertes) * 0.5) - (reutilizadas * 0.3)) / total * 100));
    }

    res.json({
      ok: true,
      total,
      debiles,
      fuertes,
      reutilizadas,
      puntaje,
      detalles
    });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
};

/**
 * Exportar respaldo completo de la cuenta del usuario autenticado
 */
const exportarRespaldo = async (req, res) => {
  try {
    const usuario = await Usuario.findById(req.usuarioId, 'nombre correo');
    const items = await Contrasena.find({ usuarioId: req.usuarioId }).sort({ servicio: 1 });

    const datosDescifrados = items.map(c => ({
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
      tipo: 'respaldo_cuenta',
      fechaExportacion: new Date().toISOString(),
      cuenta: {
        nombre: usuario ? usuario.nombre : 'Usuario',
        correo: usuario ? usuario.correo : ''
      },
      total: datosDescifrados.length,
      boveda: datosDescifrados
    };

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="passgest_backup_${(usuario ? usuario.correo : 'cuenta').replace(/[^a-zA-Z0-9]/g, '_')}_${Date.now()}.json"`);
    res.json(respaldo);
  } catch (err) {
    console.error('Error al exportar respaldo:', err);
    res.status(500).json({ ok: false, error: 'Error al generar respaldo de la cuenta' });
  }
};

/**
 * Restaurar / Importar respaldo de contraseñas a la cuenta del usuario
 */
const importarRespaldo = async (req, res) => {
  try {
    const { boveda } = req.body;
    if (!Array.isArray(boveda) || boveda.length === 0) {
      return res.status(400).json({ ok: false, error: 'El archivo de respaldo no contiene contraseñas válidas' });
    }

    let importadas = 0;
    let actualizadas = 0;

    for (const item of boveda) {
      const servicio = item.servicio || item.nombre;
      const usuario = item.usuario || item.correo;
      const contrasena = item.contrasena;

      if (!servicio || !contrasena) continue;

      const contrasenaCifrada = cifrar(contrasena);

      const existente = await Contrasena.findOne({
        usuarioId: req.usuarioId,
        servicio: servicio,
        usuario: usuario || ''
      });

      if (existente) {
        existente.contrasena = contrasenaCifrada;
        existente.notas = item.notas || existente.notas || '';
        existente.categoria = item.categoria || existente.categoria || 'General';
        await existente.save();
        actualizadas++;
      } else {
        const nuevo = new Contrasena({
          usuarioId: req.usuarioId,
          servicio,
          usuario: usuario || '',
          contrasena: contrasenaCifrada,
          notas: item.notas || '',
          categoria: item.categoria || 'General'
        });
        await nuevo.save();
        importadas++;
      }
    }

    // Notificar en tiempo real a todas las apps del usuario
    notificarCambio(req.usuarioId, { accion: 'restaurar', importadas, actualizadas });

    res.json({
      ok: true,
      mensaje: `Respaldo restaurado con éxito. ${importadas} creadas, ${actualizadas} actualizadas.`,
      importadas,
      actualizadas
    });
  } catch (err) {
    console.error('Error al importar respaldo:', err);
    res.status(500).json({ ok: false, error: 'Error al procesar el respaldo' });
  }
};

/**
 * Auditar todas las contraseñas del usuario contra Have I Been Pwned (k-Anonymity)
 */
const auditarFiltraciones = async (req, res) => {
  try {
    const items = await Contrasena.find({ usuarioId: req.usuarioId }).sort({ servicio: 1 });
    const descifradas = items.map(c => ({
      _id: c._id,
      servicio: c.servicio,
      usuario: c.usuario,
      contrasena: descifrar(c.contrasena)
    }));

    const resultado = await auditarListaFiltraciones(descifradas);
    res.json({ ok: true, ...resultado });
  } catch (err) {
    console.error('Error en auditoría HIBP:', err.message);
    res.status(502).json({
      ok: false,
      error: 'No se pudo consultar Have I Been Pwned en este momento'
    });
  }
};

/**
 * Verificar una contraseña puntual contra HIBP sin almacenarla ni enviarla en claro
 */
const verificarFiltracion = async (req, res) => {
  try {
    const { contrasena } = req.body;
    if (!contrasena) {
      return res.status(400).json({ ok: false, error: 'La contraseña es requerida' });
    }
    const resultado = await verificarContrasenaFiltrada(contrasena);
    res.json({ ok: true, ...resultado });
  } catch (err) {
    res.status(502).json({
      ok: false,
      error: 'No se pudo verificar contra Have I Been Pwned'
    });
  }
};

module.exports = {
  crear,
  obtenerTodas,
  obtenerPorId,
  actualizar,
  eliminar,
  generar,
  auditarSalud,
  exportarRespaldo,
  importarRespaldo,
  auditarFiltraciones,
  verificarFiltracion
};
