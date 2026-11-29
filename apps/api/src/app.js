const express = require('express');
const corsMiddleware = require('./middlewares/cors');
const errorHandler = require('./middlewares/errorHandler');
const proyectosRoutes = require('./routes/proyectos.routes');
const contactoRoutes = require('./routes/contacto.routes');
const resenasRoutes = require('./routes/resenas.routes');
const fdaRoutes = require('./routes/fda.routes');

const app = express();

app.use(corsMiddleware);
app.use(express.json({ limit: '2mb' })); // un CV en HTML pesa decenas de KB

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/proyectos', proyectosRoutes);
app.use('/api/contacto', contactoRoutes);
app.use('/api/resenas', resenasRoutes);
app.use('/api/fda', fdaRoutes);

app.use(errorHandler);

module.exports = app;
