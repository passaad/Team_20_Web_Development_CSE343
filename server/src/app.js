const express = require('express');
const cors = require('cors');
const path = require('path');
const swaggerUi = require('swagger-ui-express');
const config = require('./config');

const authRoutes = require('./routes/auth');
const eventRoutes = require('./routes/events');
const bookingRoutes = require('./routes/bookings');
const commentRoutes = require('./routes/comments');
const flagRoutes = require('./routes/flags');
const aiRoutes = require('./routes/ai');

const app = express();

const allowedOrigins = [config.attendeeUrl, config.organizerUrl];

for (let port = 5173; port <= 5177; port++) {
  const devOrigin = 'http://localhost:' + port;
  if (allowedOrigins.indexOf(devOrigin) === -1) {
    allowedOrigins.push(devOrigin);
  }
}

app.use(cors({
  origin: function (origin, callback) {
    if (origin === undefined || allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      callback(new Error('This origin is not allowed by CORS.'));
    }
  }
}));

app.use(express.json());

app.get('/api/health', function (req, res) {
  res.json({ status: 'ok' });
});

app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/comments', commentRoutes);
app.use('/api/flags', flagRoutes);
app.use('/api/ai', aiRoutes);

app.get('/api/docs/openapi.yaml', function (req, res) {
  res.sendFile(path.join(__dirname, '../../docs/openapi.yaml'));
});

const swaggerOptions = {
  swaggerOptions: { url: '/api/docs/openapi.yaml' }
};

app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(null, swaggerOptions));

app.use(function notFound(req, res) {
  res.status(404).json({ message: 'API route not found.' });
});

app.use(function errorHandler(error, req, res, next) {
  if (error.name === 'CastError') {
    return res.status(400).json({ message: 'That id is not valid.' });
  }
  if (error.code === 11000) {
    const duplicateFields = error.keyPattern || {};
    if (duplicateFields.createdBy !== undefined) {
      return res.status(400).json({ message: 'You already flagged this person for this event.' });
    }
    return res.status(400).json({ message: 'That email is already used.' });
  }
  const status = error.status || 400;
  res.status(status).json({ message: error.message || 'Something went wrong.' });
});

module.exports = app;
