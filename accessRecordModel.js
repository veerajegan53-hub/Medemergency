const { pool } = require('../config/db');

async function logAccess({ patientId, doctorId, accessType, accessStatus = 'granted' }) {
  const result = await pool.query(
    `INSERT INTO access_records (patient_id, doctor_id, access_type, access_status)
     VALUES ($1,$2,$3,$4) RETURNING *`,
    [patientId, doctorId, accessType, accessStatus],
  );
  return result.rows[0];
}

async function listAccessForDoctor(doctorId) {
  const result = await pool.query(
    `SELECT a.*, p.display_id AS patient_display_id, p.full_name AS patient_name
     FROM access_records a
     JOIN patients p ON p.patient_id = a.patient_id
     WHERE a.doctor_id = $1 ORDER BY a.created_at DESC`,
    [doctorId],
  );
  return result.rows;
}

async function listAccessForPatient(patientId) {
  const result = await pool.query(
    `SELECT a.*, d.display_id AS doctor_display_id, d.full_name AS doctor_name
     FROM access_records a
     JOIN doctors d ON d.doctor_id = a.doctor_id
     WHERE a.patient_id = $1 ORDER BY a.created_at DESC`,
    [patientId],
  );
  return result.rows;
}

module.exports = { logAccess, listAccessForDoctor, listAccessForPatient };