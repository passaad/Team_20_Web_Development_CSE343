const mongoose = require('mongoose');
const config = require('./config');

async function connectDB() {
  let lastError = null;

  for (let attempt = 1; attempt <= 5; attempt++) {
    try {
      await mongoose.connect(config.mongoUri, {
        serverSelectionTimeoutMS: 45000,
        family: 4
      });
      console.log('Connected to MongoDB');
      return;
    } catch (error) {
      lastError = error;
      console.log('Database connection attempt ' + attempt + ' failed. Retrying...');

      try {
        await mongoose.disconnect();
      } catch (cleanupError) {
      }
    }
  }

  throw lastError;
}

module.exports = connectDB;
