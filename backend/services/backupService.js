const cron = require('node-cron');
const { exec } = require('child_process');
const fs = require('fs-extra');
const path = require('path');

const CARPETA_RESPALDOS = path.resolve(__dirname, '../respaldos');
const INTERVALO_MS = parseInt(process.env.BACKUP_INTERVAL) || 86400000;
const RUTA_MONGODUMP = '"C:\\Program Files\\MongoDB\\mongodb-database-tools\\bin\\mongodump.exe"';

fs.ensureDirSync(CARPETA_RESPALDOS);
console.log(`📂 Carpeta de respaldos lista en: ${CARPETA_RESPALDOS}`);

const hacerRespaldo = () => {
  const fecha = new Date().toISOString().replace(/[:.]/g, '-');
  const rutaSalida = path.join(CARPETA_RESPALDOS, `respaldo-${fecha}`);
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/gestorContrasenas';
  const cmd = `${RUTA_MONGODUMP} --uri="${uri}" -o "${rutaSalida}"`;

  exec(cmd, (err, stdout, stderr) => {
    if (err) {
      console.error('❌ Error al hacer respaldo:', err.message);
      if (stderr) console.error('Detalles:', stderr.trim());
      return;
    }
    console.log(`✅ Respaldo creado: respaldo-${fecha}`);
    console.log(`📂 Ubicación: ${rutaSalida}`);
  });
};

// Programar respaldo automático
const minutos = INTERVALO_MS / 1000 / 60;
cron.schedule(`*/${minutos} * * * *`, hacerRespaldo);

// ✅ AQUÍ AGREGAS LA LÍNEA NUEVA: respaldo inmediato al iniciar
hacerRespaldo();

if (require.main === module) {
  console.log('🔄 Generando respaldo manual...');
  hacerRespaldo();
}

module.exports = { hacerRespaldo };