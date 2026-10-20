const db = require('../config/db');
const bcrypt = require('bcryptjs');

/**
 * Modelo de Usuario
 * Representa los usuarios del sistema (administradores)
 */
class User {
  constructor(data) {
    this.id = data.id_usuario;
    this.nombres = data.nombres;
    this.apellidos = data.apellidos;
    this.usuario = data.usuario;
    this.password = data.password; // Solo para uso interno, no exponer
    this.idRol = data.id_rol;
    this.rol = data.nombre_rol;
    this.estado = data.estado;
    this.creadoEn = data.creado_en;
    this._passwordHash = data.password;
  }

  /**
   * Buscar usuario por nombre de usuario
   * @param {string} username - Nombre de usuario
   * @returns {Promise<User|null>}
   */
  static async findByUsername(username) {
    const [rows] = await db.execute(
      `SELECT u.*, r.nombre as nombre_rol 
       FROM usuarios u 
       JOIN roles r ON u.id_rol = r.id_rol 
       WHERE u.usuario = ? AND u.estado = 'ACTIVO'`,
      [username]
    );
    
    return rows.length > 0 ? new User(rows[0]) : null;
  }

  /**
   * Buscar usuario por ID
   * @param {number} id - ID del usuario
   * @returns {Promise<User|null>}
   */
  static async findById(id) {
    const [rows] = await db.execute(
      `SELECT u.*, r.nombre as nombre_rol 
       FROM usuarios u 
       JOIN roles r ON u.id_rol = r.id_rol 
       WHERE u.id_usuario = ?`,
      [id]
    );
    
    return rows.length > 0 ? new User(rows[0]) : null;
  }

  static async updateLastAccess(id) {
    const [result] = await db.execute(
      'UPDATE usuarios SET ultimo_acceso = NOW() WHERE id_usuario = ?',
      [id]
    );
    return result.affectedRows > 0;
  }

  /**
   * Verificar contraseña
   * @param {string} password - Contraseña a verificar
   * @returns {Promise<boolean>}
   */
  async verifyPassword(password) {
    return bcrypt.compareSync(password, this.password);
  }

  /**
   * Crear nuevo usuario
   * @param {Object} data - Datos del usuario
   * @returns {Promise<User>}
   */
  static async create(data) {
    const hashedPassword = bcrypt.hashSync(data.password, 10);
    
    const [result] = await db.execute(
      `INSERT INTO usuarios (nombres, apellidos, usuario, password, id_rol, estado) 
       VALUES (?, ?, ?, ?, ?, 'ACTIVO')`,
      [data.nombres, data.apellidos, data.usuario, hashedPassword, data.idRol || 1]
    );
    
    return this.findById(result.insertId);
  }


  /**
   * Actualizar contraseña del usuario
   * @param {number} id - ID del usuario
   * @param {string} newPassword - Nueva contraseña plana
   * @returns {Promise<boolean>}
   */
  static async updatePassword(id, newPassword) {
    const hashedPassword = bcrypt.hashSync(newPassword, 10);
    const [result] = await db.execute(
      'UPDATE usuarios SET password = ? WHERE id_usuario = ?',
      [hashedPassword, id]
    );
    return result.affectedRows > 0;
  }

  /**
   * Convertir a objeto JSON seguro (sin datos sensibles)
   */
  toJSON() {
    return {
      id: this.id,
      nombres: this.nombres,
      apellidos: this.apellidos,
      usuario: this.usuario,
      rol: this.rol,
      estado: this.estado
    };
  }
}

module.exports = User;
