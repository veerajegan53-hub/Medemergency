const { pool } = require('../config/db');

async function addHistoryEntry({
  patientId, category, description, createdByRole, createdById,
}) {
  const isEditableByPatient = createdByRole === 'patient';
  const result = await pool.query(
    `INSERT INTO medical_history (
        patient_id, category, description, created_by_role, created_by_id, is_editable_by_patient
      ) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
    [patientId, category, description, createdByRole, createdById, isEditableByPatient],
  );
  return result.rows[0];
}

async function listHistoryForPatient(patientId) {
  const result = await pool.query(
    `SELECT * FROM medical_history WHERE patient_id = $1 ORDER BY created_at DESC`,
    [patientId],
  );
  return result.rows;
}

async function findHistoryEntry(historyId) {
  const result = await pool.query(`SELECT * FROM medical_history WHERE history_id = $1`, [historyId]);
  return result.rows[0] || null;
}

/**
 * Only the patient who created a patient-added entry may edit it.
 * Doctor-added entries are never editable by the patient (enforced here + in controller).
 */
async function updateOwnHistoryEntry(historyId, patientId, { category, description }) {
  const result = await pool.query(
    `UPDATE medical_history
     SET category = COALESCE($1, category), description = COALESCE($2, description)
     WHERE history_id = $3 AND patient_id = $4 AND created_by_role = 'patient'
     RETURNING *`,
    [category || null, description || null, historyId, patientId],
  );
  return result.rows[0] || null;
}

module.exports = {
  addHistoryEntry,
  listHistoryForPatient,
  findHistoryEntry,
  updateOwnHistoryEntry,
};