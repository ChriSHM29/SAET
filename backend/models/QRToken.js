const db = require('../config/db');

/**
 * Modelo de Credencial QR
 * Gestiona los tokens QR generados para operadores
 */
class QRToken {
  constructor(data) {
    this.id = data.id_credencial;
    this.idOperador = data.id_operador;
    this.token = data.token;
    this.fechaEmision = data.fecha_emision;
    this.fechaExpiracion = data.fecha_expiracion;
    this.estado = data.estado;
  }

  /**
   * Crear nueva credencial QR
   * @param {Object} data - Datos de la credencial
   * @returns {Promise<QRToken>}
   */
  static async create(data) {
    const [result] = await db.execute(
      `INSERT INTO credenciales_qr 
       (id_operador, token, fecha_emision, fecha_expiracion, estado) 
       VALUES (?, ?, NOW(), DATE_ADD(NOW(), INTERVAL ? MINUTE), 'VIGENTE')`,
      [data.idOperador, data.token, data.expiresInMinutes || 15]
    );
    
    return this.findById(result.insertId);
  }

  /**
   * Buscar credencial por ID
   * @param {number} id - ID de la credencial
   * @returns {Promise<QRToken|null>}
   */
  static async findById(id) {
    const [rows] = await db.execute(
      'SELECT * FROM credenciales_qr WHERE id_credencial = ?',
      [id]
    );
    return rows.length > 0 ? new QRToken(rows[0]) : null;
  }

  /**
   * Buscar credencial por token
   * @param {string} token - Token JWT
   * @returns {Promise<QRToken|null>}
   */
  static async findByToken(token) {
    const [rows] = await db.execute(
      'SELECT * FROM credenciales_qr WHERE token = ?',
      [token]
    );
    return rows.length > 0 ? new QRToken(rows[0]) : null;
  }

  /**
   * Obtener credenciales de un operador
   * @param {number} idOperador - ID del operador
   * @param {Object} options - Opciones de filtrado
   * @returns {Promise<QRToken[]>}
   */
  static async findByOperator(idOperador, options = {}) {
    let query = 'SELECT * FROM credenciales_qr WHERE id_operador = ?';
    const params = [idOperador];
    
    if (options.estado) {
      query += ' AND estado = ?';
      params.push(options.estado);
    }
    
    query += ' ORDER BY fecha_emision DESC';
    
    if (options.limit) {
      const safeLimit = Math.max(1, Math.min(parseInt(options.limit, 10) || 10, 100));
      query += ` LIMIT ${safeLimit}`;
    }
    
    const [rows] = await db.execute(query, params);
    return rows.map(row => new QRToken(row));
  }

  /**
   * Revocar credencial
   * @param {number} id - ID de la credencial
   * @returns {Promise<QRToken>}
   */
  static async revoke(id) {
    await db.execute(
      "UPDATE credenciales_qr SET estado = 'REVOCADO' WHERE id_credencial = ?",
      [id]
    );
    return this.findById(id);
  }

  /**
   * Revocar todas las credenciales de un operador
   * @param {number} idOperador - ID del operador
   * @returns {Promise<number>}
   */
  static async revokeAllByOperator(idOperador) {
    const [result] = await db.execute(
      "UPDATE credenciales_qr SET estado = 'REVOCADO' WHERE id_operador = ? AND estado = 'VIGENTE'",
      [idOperador]
    );
    return result.affectedRows;
  }

  /**
   * Marcar credenciales expiradas
   * @returns {Promise<number>}
   */
  static async markExpired() {
    const [result] = await db.execute(
      "UPDATE credenciales_qr SET estado = 'EXPIRADO' WHERE estado = 'VIGENTE' AND fecha_expiracion < NOW()"
    );
    return result.affectedRows;
  }

  /**
   * Verificar si la credencial está vigente
   * @returns {boolean}
   */
  isValid() {
    return this.estado === 'VIGENTE' && new Date(this.fechaExpiracion) > new Date();
  }

  /**
   * Verificar si está expirada
   * @returns {boolean}
   */
  isExpired() {
    return this.estado === 'EXPIRADO' || new Date(this.fechaExpiracion) <= new Date();
  }

  /**
   * Verificar si está revocada
   * @returns {boolean}
   */
  isRevoked() {
    return this.estado === 'REVOCADO';
  }

  /**
   * Convertir a objeto JSON
   */
  toJSON() {
    return {
      id: this.id,
      idOperador: this.idOperador,
      fechaEmision: this.fechaEmision,
      fechaExpiracion: this.fechaExpiracion,
      estado: this.estado,
      isValid: this.isValid(),
      isExpired: this.isExpired(),
      isRevoked: this.isRevoked()
    };
  }
}

module.exports = QRToken;
