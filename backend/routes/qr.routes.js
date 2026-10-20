const express = require('express');
const { body, param } = require('express-validator');
const rateLimit = require('express-rate-limit');
const qrController = require('../controllers/qr.controller');
const { authenticateToken, requireAdmin, requireAnyRole } = require('../middleware/auth');

const router = express.Router();

// Rate limiting para verificación pública
const verifyLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minuto
  max: 30, // 30 verificaciones por minuto
  message: {
    success: false,
    error: 'Demasiadas verificaciones. Intente nuevamente en un momento.'
  }
});

// Validaciones
const generateValidation = [
  body('idOperador')
    .notEmpty().withMessage('El ID del operador es obligatorio')
    .isInt({ min: 1 }).withMessage('ID de operador inválido')
];

const idValidation = [
  param('id').isInt({ min: 1 }).withMessage('ID inválido')
];

// Ruta pública de verificación (con rate limiting)
router.post('/verify', verifyLimiter, (req, res, next) => qrController.verify(req, res, next));

// Rutas protegidas (requieren autenticación)
router.use(authenticateToken);

router.post('/generate', requireAnyRole('ADMIN', 'OPERADOR'), generateValidation, (req, res, next) => qrController.generate(req, res, next));
router.get('/operator/:id/history', requireAnyRole('ADMIN', 'OPERADOR'), idValidation, (req, res, next) => qrController.getHistory(req, res, next));
router.post('/:id/revoke', requireAdmin, idValidation, (req, res, next) => qrController.revoke(req, res, next));

module.exports = router;
