require('dotenv').config();
const mongoose = require('mongoose');
const app = require('./app');
const { connectDB } = require('./config/db');
const { startScheduler, stopScheduler } = require('./jobs/messageScheduler');

const PORT = process.env.PORT || 3000;

const start = async () => {
  await connectDB();
  console.log('MongoDB connected');

  await startScheduler();

  const server = app.listen(PORT, () => console.log(`Server running on port ${PORT} (pid ${process.pid})`));

  const shutdown = () => {
    stopScheduler();
    server.close(() => {
      mongoose.disconnect().finally(() => process.exit(0));
    });
    setTimeout(() => process.exit(0), 5000);
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
};

start().catch((err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});
