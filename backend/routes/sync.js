// routes/sync.js
const express = require('express');
const jwt = require('jsonwebtoken');
const { conectarCliente } = require('../services/syncService');
const router = express.Router();

const JWT_SECRET = process.env.JWT_SECRET || 'ClaveSecretaCambiarEnProduccion';

/**
 * Middleware para validar el token JWT desde header o query param (útil para EventSource)
 */
function autenticarSSE(req, res, next) {
  let token = req.query.token;

  if (!token && req.headers['authorization']) {
    const authHeader = req.headers['authorization'];
    if (authHeader.startsWith('Bearer ')) {
      token = authHeader.split(' ')[1];
    }
  }

  if (!token) {
    return res.status(401).json({ ok: false, error: 'Token no proporcionado' });
  }

  try {
    const decodificado = jwt.verify(token, JWT_SECRET);
    req.usuarioId = String(decodificado.id);
    next();
  } catch (error) {
    return res.status(401).json({ ok: false, error: 'Token inválido o expirado' });
  }
}

// Endpoint de streaming SSE en tiempo real
router.get('/stream', autenticarSSE, (req, res) => {
  conectarCliente(req.usuarioId, req, res);
});

module.exports = router;
