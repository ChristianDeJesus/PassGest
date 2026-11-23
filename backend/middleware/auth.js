// middleware/auth.js
const jwt = require('jsonwebtoken');

function verificarToken(req, res, siguiente) {
  const encabezado = req.headers['authorization'];
  const token = encabezado && encabezado.startsWith('Bearer ') 
    ? encabezado.split(' ')[1] 
    : null;

  if (!token) {
    return res.status(401).json({ error: 'No autorizado' });
  }

  try {
    const decodificado = jwt.verify(
      token,
      process.env.JWT_SECRET || 'ClaveSecretaCambiarEnProduccion'
    );
    req.usuarioId = decodificado.id;
    req.rol = decodificado.rol;
    siguiente();
  } catch {
    return res.status(401).json({ error: 'Token inválido' });
  }
}

module.exports = { verificarToken };