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
  auditarSalud,
  exportarRespaldo,
  importarRespaldo,
  auditarFiltraciones,
  verificarFiltracion
} = require('../controllers/passwordController');

const router = express.Router();

// Todas las rutas de contraseñas requieren autenticación con token JWT
router.use(verificarToken);

// Endpoints
router.get('/salud', auditarSalud);
router.get('/filtraciones', auditarFiltraciones);
router.post('/verificar-filtracion', verificarFiltracion);
router.get('/respaldo/exportar', exportarRespaldo);
router.post('/respaldo/importar', importarRespaldo);
router.get('/', obtenerTodas);
router.post('/', crear);
router.post('/generar', generar);
router.get('/:id', obtenerPorId);
router.put('/:id', actualizar);
router.delete('/:id', eliminar);

module.exports = router;
