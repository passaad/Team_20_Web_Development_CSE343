const app = require('./app');
const config = require('./config');
const connectDB = require('./db');

async function start() {
  await connectDB();
  app.listen(config.port, function () {
    console.log('API listening on http://localhost:' + config.port);
  });
}

start().catch(function (error) {
  console.error('Could not start the server:', error.message);
  process.exit(1);
});
