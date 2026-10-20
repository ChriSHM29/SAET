const { isDemoReadOnly } = require('../config/demo');

const allowedDemoWrites = new Set([
  'POST /api/auth/login',
  'POST /api/qr/verify'
]);

const demoReadOnly = (req, res, next) => {
  if (!isDemoReadOnly() || ['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    return next();
  }

  if (allowedDemoWrites.has(`${req.method} ${req.path}`)) {
    return next();
  }

  return res.status(403).json({
    success: false,
    code: 'DEMO_READ_ONLY',
    error: 'La demo pública es de solo lectura. Esta operación no modifica los datos.'
  });
};

module.exports = { demoReadOnly };
