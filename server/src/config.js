require('dotenv').config();

const dns = require('dns');

if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET must be set when NODE_ENV is production.');
}

const openRouterKey = process.env.OPENROUTER_API_KEY || '';
const openAiKey = process.env.OPENAI_API_KEY || '';
let aiKey = openRouterKey;
if (aiKey === '') {
  aiKey = openAiKey;
}

const config = {
  port: Number(process.env.PORT || 4000),
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/event-ticketing',
  jwtSecret: process.env.JWT_SECRET || 'dev-only-secret-change-me',
  attendeeUrl: process.env.ATTENDEE_URL || 'http://localhost:5173',
  organizerUrl: process.env.ORGANIZER_URL || 'http://localhost:5174',
  openRouterKey: openRouterKey,
  openAiKey: openAiKey,
  aiKey: aiKey,
  aiModel: process.env.AI_MODEL || 'google/gemma-4-26b-a4b-it'
};

if (config.mongoUri.indexOf('mongodb+srv://') === 0) {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
}

module.exports = config;
