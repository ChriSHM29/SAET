const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { validationResult } = require('express-validator');
const User = require('../models/User');
const { isDemoReadOnly } = require('../config/demo');

/**
 * Controlador de Autenticación
 * Gestiona el login y generación de tokens JWT
 */
class AuthController {
  /**
   * POST /api/auth/login
   * Autenticar usuario y generar JWT
   */
  async login(req, res, next) {
    try {
      // Validar errores de express-validator
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          error: 'Datos de entrada inválidos',
          details: errors.array()
        });
      }
      
      const { usuario, password } = req.body;
      
      // Buscar usuario
      const user = await User.findByUsername(usuario);
      
      if (!user) {
        return res.status(401).json({
          success: false,
          error: 'Credenciales inválidas'
        });
      }
      
      // Verificar contraseña
      // Para demo universitaria, se puede usar comparación simple
      // En producción: const isValid = await bcrypt.compare(password, user.password);
      const isValid = await user.verifyPassword(password);
      
      if (!isValid) {
        return res.status(401).json({
          success: false,
          error: 'Credenciales inválidas'
        });
      }

      if (!isDemoReadOnly()) {
        await User.updateLastAccess(user.id);
      }
      
      // Generar JWT
      const token = jwt.sign(
        {
          id: user.id,
          usuario: user.usuario,
          nombres: user.nombres,
          apellidos: user.apellidos,
          rol: user.rol
        },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || '2h' }
      );
      
      res.json({
        success: true,
        message: 'Autenticación exitosa',
        data: {
          token,
          user: user.toJSON(),
          expiresIn: process.env.JWT_EXPIRES_IN || '2h'
        }
      });
      
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/auth/me
   * Obtener información del usuario autenticado
   */
  async me(req, res, next) {
    try {
      const user = await User.findById(req.user.id);
      
      if (!user) {
        return res.status(404).json({
          success: false,
          error: 'Usuario no encontrado'
        });
      }
      
      res.json({
        success: true,
        data: user.toJSON()
      });
      
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/auth/change-password
   * Cambiar contraseña del usuario
   */
  async changePassword(req, res, next) {
    try {
      const { currentPassword, newPassword } = req.body;
      
      // Validar nueva contraseña
      if (!newPassword || newPassword.length < 6) {
        return res.status(400).json({
          success: false,
          error: 'La nueva contraseña debe tener al menos 6 caracteres'
        });
      }
      
      // Buscar usuario
      const user = await User.findById(req.user.id);
      
      if (!user) {
        return res.status(404).json({
          success: false,
          error: 'Usuario no encontrado'
        });
      }
      
      // Verificar contraseña actual
      const isValid = await user.verifyPassword(currentPassword);
      
      if (!isValid) {
        return res.status(401).json({
          success: false,
          error: 'Contraseña actual incorrecta'
        });
      }
      
      await User.updatePassword(user.id, newPassword);
      
      res.json({
        success: true,
        message: 'Contraseña actualizada exitosamente'
      });
      
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new AuthController();
