const mongoose = require('mongoose');

const conectarDB = async () => {
  try {
    const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/passgest';
    await mongoose.connect(uri);
    console.log(`✅ MongoDB conectada en: ${uri}`);
  } catch (err) {
    console.error('❌ Error al conectar a MongoDB:', err.message);
    process.exit(1);
  }
};

module.exports = conectarDB;
