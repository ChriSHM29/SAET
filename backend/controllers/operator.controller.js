const { validationResult } = require('express-validator');
const Operator = require('../models/Operator');
const QRToken = require('../models/QRToken');

/**
 * Controlador de Operadores
 * Gestiona CRUD de guías y agencias
 */
class OperatorController {
  /**
   * GET /api/operators
   * Listar todos los operadores con paginación
   */
  async list(req, res, next) {
    try {
      const { page = 1, limit = 10, estado, tipo, search } = req.query;
      
      const result = await Operator.findAll({
        page: parseInt(page),
        limit: parseInt(limit),
        estado,
        tipo,
        search
      });
      
      res.json({
        success: true,
        data: {
          operators: result.operators.map(op => op.toJSON()),
          pagination: {
            page: result.page,
            limit: parseInt(limit),
            total: result.total,
            totalPages: result.totalPages
          }
        }
      });
      
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/operators/:id
   * Obtener un operador por ID
   */
  async getById(req, res, next) {
    try {
      const { id } = req.params;
      const operator = await Operator.findById(id);
      
      if (!operator) {
        return res.status(404).json({
          success: false,
          error: 'Operador no encontrado'
        });
      }
      
      res.json({
        success: true,
        data: operator.toJSON()
      });
      
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/operators
   * Crear nuevo operador
   */
  async create(req, res, next) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          error: 'Datos de entrada inválidos',
          details: errors.array()
        });
      }
      
      const operatorData = req.body;
      
      // Verificar si ya existe el documento
      const existingByDoc = await Operator.findByDocumento(operatorData.documento);
      if (existingByDoc) {
        return res.status(409).json({
          success: false,
          error: 'Ya existe un operador con ese documento'
        });
      }
      
      // Verificar si ya existe el código de autorización
      const existingByCode = await Operator.findByCodigoAutorizacion(operatorData.codigoAutorizacion);
      if (existingByCode) {
        return res.status(409).json({
          success: false,
          error: 'Ya existe un operador con ese código de autorización'
        });
      }
      
      const operator = await Operator.create(operatorData);
      
      res.status(201).json({
        success: true,
        message: 'Operador creado exitosamente',
        data: operator.toJSON()
      });
      
    } catch (error) {
      next(error);
    }
  }

  /**
   * PUT /api/operators/:id
   * Actualizar operador
   */
  async update(req, res, next) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          error: 'Datos de entrada inválidos',
          details: errors.array()
        });
      }

      const { id } = req.params;
      const updateData = req.body;
      
      const operator = await Operator.findById(id);
      
      if (!operator) {
        return res.status(404).json({
          success: false,
          error: 'Operador no encontrado'
        });
      }
      
      const updated = await Operator.update(id, updateData);
      
      res.json({
        success: true,
        message: 'Operador actualizado exitosamente',
        data: updated.toJSON()
      });
      
    } catch (error) {
      next(error);
    }
  }

  /**
   * PATCH /api/operators/:id/status
   * Cambiar estado del operador
   */
  async changeStatus(req, res, next) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          error: 'Datos de entrada inválidos',
          details: errors.array()
        });
      }

      const { id } = req.params;
      const { estado } = req.body;
      
      const validStates = ['ACTIVO', 'SUSPENDIDO', 'REVOCADO'];
      if (!validStates.includes(estado)) {
        return res.status(400).json({
          success: false,
          error: 'Estado no válido. Use: ACTIVO, SUSPENDIDO o REVOCADO'
        });
      }
      
      const operator = await Operator.findById(id);
      
      if (!operator) {
        return res.status(404).json({
          success: false,
          error: 'Operador no encontrado'
        });
      }
      
      // Si se revoca o suspende, revocar todos los QR vigentes
      if (estado === 'REVOCADO' || estado === 'SUSPENDIDO') {
        await QRToken.revokeAllByOperator(id);
      }
      
      const updated = await Operator.changeStatus(id, estado);
      
      res.json({
        success: true,
        message: `Estado actualizado a ${estado}`,
        data: updated.toJSON()
      });
      
    } catch (error) {
      next(error);
    }
  }

  /**
   * DELETE /api/operators/:id
   * Eliminar operador
   */
  async delete(req, res, next) {
    try {
      const { id } = req.params;
      
      const operator = await Operator.findById(id);
      
      if (!operator) {
        return res.status(404).json({
          success: false,
          error: 'Operador no encontrado'
        });
      }
      
      // Revocar todos los QR antes de eliminar
      await QRToken.revokeAllByOperator(id);
      
      await Operator.delete(id);
      
      res.json({
        success: true,
        message: 'Operador eliminado exitosamente'
      });
      
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new OperatorController();
