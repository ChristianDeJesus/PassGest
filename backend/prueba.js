require('dotenv').config();
console.log('ENCRYPTION_KEY:', process.env.ENCRYPTION_KEY);
console.log('Longitud:', process.env.ENCRYPTION_KEY?.length);