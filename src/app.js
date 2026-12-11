const express = require('express');
const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./config/swagger');

const app = express();
app.use(express.json());

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  customSiteTitle: 'Insurance Policy API Documentation',
}));

app.use('/api/upload', require('./routes/uploadRoutes'));
app.use('/api/policies', require('./routes/policyRoutes'));
app.use('/api/messages', require('./routes/messageRoutes'));

app.get('/health', (req, res) => res.json({ status: 'ok', pid: process.pid }));

// used to test the cpu monitor
if (process.env.ENABLE_CPU_TEST === 'true') {
  app.get('/test/cpu-load', (req, res) => {
    const duration = Math.min(Number(req.query.ms) || 10000, 60000);
    res.json({ message: `Generating CPU load for ${duration}ms` });

    const end = Date.now() + duration;
    const spin = () => {
      const stop = Date.now() + 200;
      while (Date.now() < stop);
      if (Date.now() < end) setImmediate(spin);
    };
    setImmediate(spin);
  });
}

app.use((err, req, res, next) => {
  res.status(400).json({ message: err.message });
});

module.exports = app;
