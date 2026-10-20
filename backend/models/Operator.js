const db = require('../config/db');

/**
 * Modelo de Operador
 * Representa guías y agencias de turismo registradas
 */
class Operator {
  constructor(data) {
    this.id = data.id_operador;
    this.tipo = data.tipo;
    this.nombres = data.nombres;
    this.apellidos = data.apellidos;
    this.razonSocial = data.razon_social;
    this.documento = data.documento;
    this.codigoAutorizacion = data.codigo_autorizacion;
    this.telefono = data.telefono;
    this.correo = data.correo;
    this.direccion = data.direccion;
    this.estado = data.estado;
    this.creadoEn = data.creado_en;
    this.actualizadoEn = data.actualizado_en;
  }

  /**
   * Obtener todos los operadores con paginación
   * @param {Object} options - Opciones de paginación y filtros
   * @returns {Promise<{operators: Operator[], total: number}>}
   */
  static async findAll(options = {}) {
    const { page = 1, limit = 10, estado, tipo, search } = options;
    const offset = (page - 1) * limit;
    
    let whereClause = 'WHERE 1=1';
    const params = [];
    
    if (estado) {
      whereClause += ' AND estado = ?';
      params.push(estado);
    }
    
    if (tipo) {
      whereClause += ' AND tipo = ?';
      params.push(tipo);
    }
    
    if (search) {
      whereClause += ` AND (nombres LIKE ? OR apellidos LIKE ? OR documento LIKE ? OR codigo_autorizacion LIKE ?)`;
      const searchTerm = `%${search}%`;
      params.push(searchTerm, searchTerm, searchTerm, searchTerm);
    }
    
    // Contar total
    const [countRows] = await db.execute(
      `SELECT COUNT(*) as total FROM operadores ${whereClause}`,
      params
    );
    
    // Obtener operadores
    // MySQL puede fallar con placeholders en LIMIT/OFFSET según versión/driver.
    // Por eso se sanitizan como enteros antes de insertarlos en la consulta.
    const safeLimit = Math.max(1, Math.min(parseInt(limit, 10) || 10, 100));
    const safeOffset = Math.max(0, parseInt(offset, 10) || 0);
    const [rows] = await db.execute(
      `SELECT * FROM operadores ${whereClause} 
       ORDER BY creado_en DESC 
       LIMIT ${safeLimit} OFFSET ${safeOffset}`,
      params
    );
    
    return {
      operators: rows.map(row => new Operator(row)),
      total: countRows[0].total,
      page: parseInt(page, 10) || 1,
      totalPages: Math.ceil(countRows[0].total / (parseInt(limit, 10) || 10))
    };
  }

  /**
   * Buscar operador por ID
   * @param {number} id - ID del operador
   * @returns {Promise<Operator|null>}
   */
  static async findById(id) {
    const [rows] = await db.execute(
      'SELECT * FROM operadores WHERE id_operador = ?',
      [id]
    );
    return rows.length > 0 ? new Operator(rows[0]) : null;
  }

  /**
   * Buscar operador por documento
   * @param {string} documento - Número de documento
   * @returns {Promise<Operator|null>}
   */
  static async findByDocumento(documento) {
    const [rows] = await db.execute(
      'SELECT * FROM operadores WHERE documento = ?',
      [documento]
    );
    return rows.length > 0 ? new Operator(rows[0]) : null;
  }

  /**
   * Buscar operador por código de autorización
   * @param {string} codigo - Código de autorización
   * @returns {Promise<Operator|null>}
   */
  static async findByCodigoAutorizacion(codigo) {
    const [rows] = await db.execute(
      'SELECT * FROM operadores WHERE codigo_autorizacion = ?',
      [codigo]
    );
    return rows.length > 0 ? new Operator(rows[0]) : null;
  }

  /**
   * Crear nuevo operador
   * @param {Object} data - Datos del operador
   * @returns {Promise<Operator>}
   */
  static async create(data) {
    const [result] = await db.execute(
      `INSERT INTO operadores 
       (tipo, nombres, apellidos, razon_social, documento, codigo_autorizacion, 
        telefono, correo, direccion, estado) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVO')`,
      [
        data.tipo,
        data.nombres,
        data.apellidos || null,
        data.razonSocial || null,
        data.documento,
        data.codigoAutorizacion,
        data.telefono || null,
        data.correo || null,
        data.direccion || null
      ]
    );
    
    return this.findById(result.insertId);
  }

  /**
   * Actualizar operador
   * @param {number} id - ID del operador
   * @param {Object} data - Datos a actualizar
   * @returns {Promise<Operator>}
   */
  static async update(id, data) {
    const fields = [];
    const values = [];
    
    const fieldMap = {
      'nombres': data.nombres,
      'apellidos': data.apellidos === undefined ? undefined : data.apellidos || null,
      'razon_social': data.razonSocial,
      'telefono': data.telefono,
      'correo': data.correo,
      'direccion': data.direccion
    };
    
    for (const [field, value] of Object.entries(fieldMap)) {
      if (value !== undefined) {
        fields.push(`${field} = ?`);
        values.push(value);
      }
    }
    
    if (fields.length === 0) {
      return this.findById(id);
    }
    
    values.push(id);
    
    await db.execute(
      `UPDATE operadores SET ${fields.join(', ')}, actualizado_en = NOW() WHERE id_operador = ?`,
      values
    );
    
    return this.findById(id);
  }

  /**
   * Cambiar estado del operador
   * @param {number} id - ID del operador
   * @param {string} estado - Nuevo estado (ACTIVO, SUSPENDIDO, REVOCADO)
   * @returns {Promise<Operator>}
   */
  static async changeStatus(id, estado) {
    await db.execute(
      'UPDATE operadores SET estado = ?, actualizado_en = NOW() WHERE id_operador = ?',
      [estado, id]
    );
    return this.findById(id);
  }

  /**
   * Eliminar operador
   * @param {number} id - ID del operador
   * @returns {Promise<boolean>}
   */
  static async delete(id) {
    const [result] = await db.execute(
      'DELETE FROM operadores WHERE id_operador = ?',
      [id]
    );
    return result.affectedRows > 0;
  }

  /**
   * Verificar si el operador está activo
   * @returns {boolean}
   */
  isActive() {
    return this.estado === 'ACTIVO';
  }

  /**
   * Obtener nombre completo o razón social
   * @returns {string}
   */
  getDisplayName() {
    if (this.tipo === 'AGENCIA') {
      return this.razonSocial || `${this.nombres} ${this.apellidos}`;
    }
    return `${this.nombres} ${this.apellidos || ''}`.trim();
  }

  /**
   * Convertir a objeto JSON
   */
  toJSON() {
    return {
      id: this.id,
      tipo: this.tipo,
      nombres: this.nombres,
      apellidos: this.apellidos,
      razonSocial: this.razonSocial,
      documento: this.documento,
      codigoAutorizacion: this.codigoAutorizacion,
      telefono: this.telefono,
      correo: this.correo,
      direccion: this.direccion,
      estado: this.estado,
      creadoEn: this.creadoEn,
      displayName: this.getDisplayName()
    };
  }
}

module.exports = Operator;
