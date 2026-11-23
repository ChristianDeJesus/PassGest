// routes/passwords.js
const express = require('express');
const { verificarToken } = require('../middleware/auth');
const {
  crear,
  obtenerTodas,
  obtenerPorId,
  actualizar,
  eliminar,
  generar,
  auditarSalud
} = require('../controllers/passwordController');

const router = express.Router();

// Todas las rutas de contraseñas requieren autenticación con token JWT
router.use(verificarToken);

// Endpoints
router.get('/salud', auditarSalud);
router.get('/', obtenerTodas);
router.post('/', crear);
router.post('/generar', generar);
router.get('/:id', obtenerPorId);
router.put('/:id', actualizar);
router.delete('/:id', eliminar);

module.exports = router;
