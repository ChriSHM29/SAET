const express = require('express');
const { body, param } = require('express-validator');
const operatorController = require('../controllers/operator.controller');
const { authenticateToken, requireAdmin, requireAnyRole } = require('../middleware/auth');

const router = express.Router();

// Todas las rutas requieren autenticación. Los permisos se aplican por ruta.
router.use(authenticateToken);

// Validaciones comunes
const operatorValidation = [
  body('tipo')
    .notEmpty().withMessage('El tipo es obligatorio')
    .isIn(['GUIA', 'AGENCIA']).withMessage('El tipo debe ser GUIA o AGENCIA'),
  body('nombres')
    .trim()
    .notEmpty().withMessage('Los nombres son obligatorios')
    .isLength({ min: 2, max: 100 }).withMessage('Los nombres deben tener entre 2 y 100 caracteres'),
  body('apellidos')
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ min: 2, max: 120 }).withMessage('Los apellidos deben tener entre 2 y 120 caracteres'),
  body('razonSocial')
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ min: 2, max: 180 }).withMessage('La razón social debe tener entre 2 y 180 caracteres'),
  body('documento')
    .trim()
    .notEmpty().withMessage('El documento es obligatorio')
    .isLength({ min: 8, max: 20 }).withMessage('El documento debe tener entre 8 y 20 caracteres'),
  body('codigoAutorizacion')
    .trim()
    .notEmpty().withMessage('El código de autorización es obligatorio')
    .isLength({ min: 5, max: 80 }).withMessage('El código debe tener entre 5 y 80 caracteres'),
  body('correo')
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isEmail().withMessage('El correo no es válido'),
  body('telefono')
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ min: 7, max: 20 }).withMessage('El teléfono debe tener entre 7 y 20 caracteres'),
  body('direccion')
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 250 }).withMessage('La dirección no debe superar 250 caracteres'),
  body('apellidos').custom((value, { req }) => {
    if (req.body.tipo === 'GUIA' && !value) throw new Error('Los apellidos son obligatorios para guías');
    return true;
  }),
  body('razonSocial').custom((value, { req }) => {
    if (req.body.tipo === 'AGENCIA' && !value) throw new Error('La razón social es obligatoria para agencias');
    return true;
  })
];

const operatorUpdateValidation = [
  body('nombres')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 }).withMessage('Los nombres deben tener entre 2 y 100 caracteres'),
  body('apellidos')
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ min: 2, max: 120 }).withMessage('Los apellidos deben tener entre 2 y 120 caracteres'),
  body('razonSocial')
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ min: 2, max: 180 }).withMessage('La razón social debe tener entre 2 y 180 caracteres'),
  body('correo')
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isEmail().withMessage('El correo no es válido'),
  body('telefono')
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ min: 7, max: 20 }).withMessage('El teléfono debe tener entre 7 y 20 caracteres'),
  body('direccion')
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 250 }).withMessage('La dirección no debe superar 250 caracteres')
];

const statusValidation = [
  body('estado')
    .notEmpty().withMessage('El estado es obligatorio')
    .isIn(['ACTIVO', 'SUSPENDIDO', 'REVOCADO']).withMessage('Estado no válido. Use: ACTIVO, SUSPENDIDO o REVOCADO')
];

const idValidation = [
  param('id').isInt({ min: 1 }).withMessage('ID inválido')
];

// Rutas
router.get('/', requireAnyRole('ADMIN', 'OPERADOR'), operatorController.list);
router.get('/:id', requireAnyRole('ADMIN', 'OPERADOR'), idValidation, operatorController.getById);
router.post('/', requireAnyRole('ADMIN', 'OPERADOR'), operatorValidation, operatorController.create);
router.put('/:id', requireAnyRole('ADMIN', 'OPERADOR'), idValidation, operatorUpdateValidation, operatorController.update);
router.patch('/:id/status', requireAdmin, idValidation, statusValidation, operatorController.changeStatus);
router.delete('/:id', requireAdmin, idValidation, operatorController.delete);

module.exports = router;
