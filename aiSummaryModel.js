const { pool } = require('../config/db');

async function saveSummary({ patientId, summaryText, language, sourceDocumentIds = [] }) {
  const result = await pool.query(
    `INSERT INTO ai_summaries (patient_id, summary_text, language, source_document_ids)
     VALUES ($1,$2,$3,$4) RETURNING *`,
    [patientId, summaryText, language, sourceDocumentIds],
  );
  return result.rows[0];
}

async function getLatestSummary(patientId, language) {
  const result = await pool.query(
    `SELECT * FROM ai_summaries WHERE patient_id = $1 AND language = $2
     ORDER BY created_at DESC LIMIT 1`,
    [patientId, language],
  );
  return result.rows[0] || null;
}

module.exports = { saveSummary, getLatestSummary };