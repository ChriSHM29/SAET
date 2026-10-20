require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');
const db = require('./config/db');
const { demoReadOnly } = require('./middleware/demo-read-only');

const {
  requestLogger,
  errorHandler,
  notFoundHandler
} = require('./middleware/auth');

// Importar rutas
const authRoutes = require('./routes/auth.routes');
const operatorRoutes = require('./routes/operator.routes');
const qrRoutes = require('./routes/qr.routes');
const publicRoutes = require('./routes/public.routes');

const app = express();
const PORT = Number(process.env.PORT) || 3015;
const corsOrigin = process.env.CORS_ORIGIN || true;

if (process.env.NODE_ENV === 'production') {
  const required = ['DB_HOST', 'DB_USER', 'DB_PASSWORD', 'DB_NAME', 'JWT_SECRET', 'QR_SECRET'];
  const missing = required.filter(name => !process.env[name]?.trim());
  if (missing.length > 0) {
    throw new Error(`Faltan variables requeridas en producción: ${missing.join(', ')}`);
  }
}

// Seguridad básica. En desarrollo se desactiva CSP para que Angular pueda consumir la API sin bloqueos.
app.use(helmet({
  contentSecurityPolicy: false
}));

// CORS configurable. En desarrollo queda abierto si no se define CORS_ORIGIN.
app.use(cors({
  origin: corsOrigin,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Logging de requests
app.use(requestLogger);
app.use(demoReadOnly);

// Health check
app.get('/api/health', async (req, res) => {
  try {
    await db.execute('SELECT 1');
    res.json({
      success: true,
      message: 'SAET API funcionando correctamente',
      api: 'ok',
      database: 'ok',
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'development',
      port: PORT
    });
  } catch (error) {
    res.status(503).json({
      success: false,
      message: 'SAET API activa, pero la base de datos no responde',
      api: 'ok',
      database: 'error',
      error: error.message,
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'development',
      port: PORT
    });
  }
});

// Rutas de la API
app.use('/api/auth', authRoutes);
app.use('/api/operators', operatorRoutes);
app.use('/api/qr', qrRoutes);
app.use('/api/public', publicRoutes);

// Servir archivos estáticos del frontend en producción
if (process.env.NODE_ENV === 'production') {
  const angularDist = path.join(__dirname, '../frontend-angular/dist/saet-angular/browser');
  app.use(express.static(angularDist));

  app.get('*', (req, res) => {
    res.sendFile(path.join(angularDist, 'index.html'));
  });
}

// Manejo de rutas no encontradas
app.use(notFoundHandler);

// Manejo de errores global
app.use(errorHandler);

// Iniciar servidor
const server = app.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════════════════════╗
║                                                        ║
║   🛡️  SAET - Sistema Anti-Estafas Turísticas           ║
║                                                        ║
║   API corriendo en: http://localhost:${PORT}             ║
║   Entorno: ${process.env.NODE_ENV || 'development'}                                    ║
║                                                        ║
╚════════════════════════════════════════════════════════╝
  `);
});

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`\n❌ El puerto ${PORT} ya está ocupado.`);
    console.error(`Cierra el proceso que lo usa con:`);
    console.error(`netstat -ano | findstr :${PORT}`);
    console.error(`taskkill /PID <PID> /F\n`);
  } else {
    console.error(error);
  }
  process.exit(1);
});

module.exports = app;
