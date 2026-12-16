// server.js
require('dotenv').config();
const os = require('os');
const express = require('express');
const cors = require('cors');
const conectarDB = require('./config/db');
const Usuario = require('./models/Usuario');
const rutasAuth = require('./routes/auth');
const rutasPasswords = require('./routes/passwords');
const rutasAdmin = require('./routes/admin');
const rutasSync = require('./routes/sync');
const { rateLimitAuth } = require('./middleware/rateLimit');

const app = express();
const PORT = process.env.PORT || process.env.PUERTO || 3001;

// Middlewares globales
app.use(cors());
app.use(express.json());

// Ruta de estado del servidor
app.get('/api/health', (req, res) => {
  res.json({ ok: true, app: 'PassGest', status: 'Servidor PassGest Activo', timestamp: new Date() });
});

// Rutas de la API
app.use('/api/auth', rateLimitAuth, rutasAuth);
app.use('/api/passwords', rutasPasswords);
app.use('/api/admin', rutasAdmin);
app.use('/api/sync', rutasSync);

// Manejador global de errores
app.use((err, req, res, next) => {
  console.error('❌ Error no controlado:', err.stack);
  res.status(500).json({ ok: false, error: 'Ocurrió un error interno en el servidor' });
});

// Inicialización de cuenta de Administrador segura desde variables de entorno
async function inicializarAdmin() {
  const correoAdmin = process.env.ADMIN_EMAIL || 'admin@passgest.local';
  const contrasenaAdmin = process.env.ADMIN_PASSWORD || 'AdminPassGest2026!';
  const nombreAdmin = process.env.ADMIN_NOMBRE || 'Administrador';

  try {
    const existe = await Usuario.findOne({ correo: correoAdmin.toLowerCase() });
    if (existe) {
      console.log(`ℹ️ Administrador verificado (${correoAdmin})`);
      return;
    }

    const admin = new Usuario({
      correo: correoAdmin.toLowerCase(),
      nombre: nombreAdmin,
      contrasena: contrasenaAdmin,
      rol: 'admin'
    });

    await admin.save();
    console.log('=============================================');
    console.log('✅ CUENTA ADMIN CREADA AUTOMÁTICAMENTE');
    console.log(`📧 Correo: ${correoAdmin}`);
    console.log('=============================================');
  } catch (error) {
    if (error.code === 11000) {
      console.log('ℹ️ Administrador ya existía.');
    } else {
      console.error('❌ Error al inicializar cuenta admin:', error.message);
    }
  }
}

// Iniciar servidor tras conectar a la base de datos
async function arrancarServidor() {
  await conectarDB();
  await inicializarAdmin();

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Servidor PassGest escuchando en http://0.0.0.0:${PORT}`);
    console.log(`🔗 Local: http://localhost:${PORT}`);
    const interfaces = os.networkInterfaces();
    for (const lista of Object.values(interfaces)) {
      for (const iface of lista || []) {
        if (iface.family === 'IPv4' && !iface.internal) {
          console.log(`📱 Móvil (Wi-Fi): http://${iface.address}:${PORT}/api`);
        }
      }
    }
  });
}

arrancarServidor();
