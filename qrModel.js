const { pool } = require('../config/db');

async function createQrMapping(patientId, qrToken) {
  const result = await pool.query(
    `INSERT INTO qr_mapping (patient_id, qr_token) VALUES ($1, $2)
     RETURNING qr_id, patient_id, qr_token, is_active, created_at`,
    [patientId, qrToken],
  );
  return result.rows[0];
}

async function findByPatientId(patientId) {
  const result = await pool.query(
    `SELECT * FROM qr_mapping WHERE patient_id = $1`,
    [patientId],
  );
  return result.rows[0] || null;
}

async function findByToken(qrToken) {
  const result = await pool.query(
    `SELECT * FROM qr_mapping WHERE qr_token = $1 AND is_active = TRUE`,
    [qrToken],
  );
  return result.rows[0] || null;
}

module.exports = { createQrMapping, findByPatientId, findByToken };