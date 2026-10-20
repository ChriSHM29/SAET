const jwt = require('jsonwebtoken');
const QRCode = require('qrcode');
const { validationResult } = require('express-validator');
const Operator = require('../models/Operator');
const QRToken = require('../models/QRToken');
const { isDemoReadOnly } = require('../config/demo');

/**
 * Controlador de QR
 * Gestiona generación y verificación de credenciales QR
 */
class QRController {
  getQrExpiresInMinutes() {
    const value = Number(process.env.QR_EXPIRES_IN_MINUTES);
    return Number.isInteger(value) && value > 0 ? value : 15;
  }

  /**
   * POST /api/qr/generate
   * Generar nuevo QR para un operador
   */
  async generate(req, res, next) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          error: 'Datos de entrada inválidos',
          details: errors.array()
        });
      }

      const { idOperador } = req.body;
      
      // Buscar operador
      const operator = await Operator.findById(idOperador);
      
      if (!operator) {
        return res.status(404).json({
          success: false,
          error: 'Operador no encontrado'
        });
      }
      
      if (!operator.isActive()) {
        return res.status(400).json({
          success: false,
          error: `No se puede generar QR: Operador ${operator.estado.toLowerCase()}`
        });
      }
      
      // Crear payload del token QR
      const payload = {
        type: 'SAET_OPERATOR_CREDENTIAL',
        operatorId: operator.id,
        documento: operator.documento,
        codigoAutorizacion: operator.codigoAutorizacion,
        nombre: operator.getDisplayName(),
        tipo: operator.tipo,
        iat: Math.floor(Date.now() / 1000)
      };
      
      // Generar JWT para el QR
      const expiresInMinutes = this.getQrExpiresInMinutes();
      const expiresIn = `${expiresInMinutes}m`;
      const token = jwt.sign(payload, process.env.QR_SECRET, { expiresIn });
      
      // Guardar en base de datos
      const qrToken = await QRToken.create({
        idOperador: operator.id,
        token,
        expiresInMinutes
      });
      
      // Generar imagen QR
      const qrImage = await QRCode.toDataURL(token, {
        width: 400,
        margin: 2,
        color: {
          dark: '#1a237e',
          light: '#ffffff'
        }
      });
      
      res.json({
        success: true,
        message: 'QR generado exitosamente',
        data: {
          qrToken: qrToken.toJSON(),
          qrImage,
          token,
          operator: operator.toJSON(),
          expiresAt: qrToken.fechaExpiracion
        }
      });
      
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/qr/verify
   * Verificar credencial QR (público)
   */
  async verify(req, res, next) {
    try {
      const { token } = req.body;
      
      if (!token) {
        return res.status(400).json({
          success: false,
          error: 'Token no proporcionado'
        });
      }
      
      let decoded;
      let result = {
        valid: false,
        operator: null,
        message: ''
      };
      let verificationResult = 'INVALIDO';
      
      try {
        // Verificar firma del JWT
        decoded = jwt.verify(token, process.env.QR_SECRET);
        
        // Verificar que sea un token de tipo correcto
        if (decoded.type !== 'SAET_OPERATOR_CREDENTIAL') {
          throw new Error('Tipo de token inválido');
        }
        
        // Verificar que la credencial exista y siga vigente en la base de datos.
        const qrToken = await QRToken.findByToken(token);

        if (!qrToken) {
          result.message = 'Credencial no registrada';
          verificationResult = 'INVALIDO';
          this.logVerification(decoded.operatorId, verificationResult, result.message);
          return res.json({ success: true, data: result });
        }

        if (qrToken.isRevoked()) {
          result.message = 'Credencial revocada';
          verificationResult = 'REVOCADO';
          this.logVerification(decoded.operatorId, verificationResult, result.message);
          return res.json({ success: true, data: result });
        }

        if (qrToken.isExpired()) {
          if (qrToken.estado === 'VIGENTE' && !isDemoReadOnly()) await QRToken.markExpired();
          result.message = 'Credencial expirada';
          verificationResult = 'EXPIRADO';
          this.logVerification(decoded.operatorId, verificationResult, result.message);
          return res.json({ success: true, data: result });
        }

        if (qrToken.estado !== 'VIGENTE') {
          result.message = 'Credencial no vigente';
          verificationResult = 'INVALIDO';
          this.logVerification(decoded.operatorId, verificationResult, result.message);
          return res.json({ success: true, data: result });
        }

        // Buscar operador
        const operator = await Operator.findById(decoded.operatorId);
        
        if (!operator) {
          result.message = 'Operador no encontrado';
        } else if (operator.estado === 'REVOCADO') {
          result.message = 'Credencial revocada';
          verificationResult = 'REVOCADO';
        } else if (operator.estado === 'SUSPENDIDO') {
          result.message = 'Operador suspendido temporalmente';
        } else if (!operator.isActive()) {
          result.message = 'Operador inactivo';
        } else {
          // Verificación exitosa
          result.valid = true;
          result.operator = operator.toJSON();
          result.message = 'Credencial válida';
          verificationResult = 'VALIDO';
        }
        
      } catch (jwtError) {
        if (jwtError.name === 'TokenExpiredError') {
          result.message = 'Credencial expirada';
          verificationResult = 'EXPIRADO';
        } else {
          result.message = 'Credencial inválida';
        }
      }
      
      // Registrar verificación (no bloqueante)
      this.logVerification(decoded?.operatorId, verificationResult, result.message);
      
      res.json({
        success: true,
        data: result
      });
      
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/qr/operator/:id/history
   * Historial de QR de un operador
   */
  async getHistory(req, res, next) {
    try {
      const { id } = req.params;
      const { limit = 10 } = req.query;
      
      const operator = await Operator.findById(id);
      
      if (!operator) {
        return res.status(404).json({
          success: false,
          error: 'Operador no encontrado'
        });
      }
      
      const tokens = await QRToken.findByOperator(id, { limit: parseInt(limit) });
      
      res.json({
        success: true,
        data: {
          operator: operator.toJSON(),
          history: tokens.map(t => t.toJSON())
        }
      });
      
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/qr/:id/revoke
   * Revocar un QR específico
   */
  async revoke(req, res, next) {
    try {
      const { id } = req.params;
      
      const qrToken = await QRToken.findById(id);
      
      if (!qrToken) {
        return res.status(404).json({
          success: false,
          error: 'Credencial no encontrada'
        });
      }
      
      if (qrToken.isRevoked()) {
        return res.status(400).json({
          success: false,
          error: 'La credencial ya está revocada'
        });
      }
      
      await QRToken.revoke(id);
      
      res.json({
        success: true,
        message: 'Credencial revocada exitosamente'
      });
      
    } catch (error) {
      next(error);
    }
  }

  /**
   * Registrar verificación en base de datos (async, no bloqueante)
   */
  async logVerification(operatorId, verificationResult, message) {
    if (isDemoReadOnly()) return;
    try {
      const db = require('../config/db');
      const result = ['VALIDO', 'INVALIDO', 'EXPIRADO', 'REVOCADO'].includes(verificationResult)
        ? verificationResult
        : 'INVALIDO';
      await db.execute(
        `INSERT INTO verificaciones (id_operador, resultado, mensaje, fecha_verificacion) 
         VALUES (?, ?, ?, NOW())`,
        [operatorId || null, result, message]
      );
    } catch (error) {
      console.error('Error registrando verificación:', error);
      // No lanzar error, es logging secundario
    }
  }
}

module.exports = new QRController();
