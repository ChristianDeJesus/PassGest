const mongoose = require('mongoose');

const conectarDB = async () => {
  try {
    // Base de datos exacta observada en MongoDB Compass: passgest
    const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/passgest';
    await mongoose.connect(uri, {
      dbName: 'passgest'
    });
    console.log(`✅ MongoDB conectada exitosamente a la base de datos: passgest`);
  } catch (err) {
    console.error('❌ Error al conectar a MongoDB passgest:', err.message);
    process.exit(1);
  }
};

module.exports = conectarDB;
