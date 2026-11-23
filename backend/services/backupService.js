const cron = require('node-cron');
const { exec } = require('child_process');
const fs = require('fs-extra');
const path = require('path');

const CARPETA_RESPALDOS = path.resolve(__dirname, '../respaldos');
const RUTA_MONGODUMP = process.env.MONGODUMP_PATH || 'mongodump';

fs.ensureDirSync(CARPETA_RESPALDOS);

const hacerRespaldo = () => {
  const fecha = new Date().toISOString().replace(/[:.]/g, '-');
  const rutaSalida = path.join(CARPETA_RESPALDOS, `respaldo-${fecha}`);
  // Base de datos exacta: passgest
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/passgest';
  const cmd = `"${RUTA_MONGODUMP}" --uri="${uri}" -o "${rutaSalida}"`;

  exec(cmd, (err, stdout, stderr) => {
    if (err) {
      console.warn('ℹ️ Respaldo automático: asegúrate de tener mongodump en el PATH si deseas respaldos binarios.');
      return;
    }
    console.log(`✅ Respaldo de passgest creado: respaldo-${fecha}`);
    console.log(`📂 Ubicación: ${rutaSalida}`);
  });
};

// Programar respaldo automático diario a las 3:00 AM (sintaxis cron válida)
cron.schedule('0 3 * * *', hacerRespaldo);

module.exports = { hacerRespaldo };
