const express = require('express');
const db = require('../config/db');
const { isDemoReadOnly } = require('../config/demo');

const router = express.Router();

router.get('/config', (req, res) => {
  res.json({
    success: true,
    data: { demoReadOnly: isDemoReadOnly() }
  });
});

router.get('/stats', async (req, res, next) => {
  try {
    const [[operatorStats]] = await db.execute(`
      SELECT
        COUNT(*) AS totalOperadores,
        SUM(CASE WHEN estado = 'ACTIVO' THEN 1 ELSE 0 END) AS operadoresActivos
      FROM operadores
    `);

    const [[verificationStats]] = await db.execute(`
      SELECT COUNT(*) AS verificacionesRealizadas
      FROM verificaciones
    `);

    res.json({
      success: true,
      data: {
        totalOperadores: Number(operatorStats.totalOperadores) || 0,
        operadoresActivos: Number(operatorStats.operadoresActivos) || 0,
        verificacionesRealizadas: Number(verificationStats.verificacionesRealizadas) || 0
      }
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
