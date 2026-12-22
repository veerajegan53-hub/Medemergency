const { pool } = require('../config/db');

async function addDocument({
  patientId, documentType, originalFilename, storedFilename, storagePath,
  mimeType, fileSizeBytes, uploadedByRole, uploadedById,
}) {
  const result = await pool.query(
    `INSERT INTO medical_documents (
        patient_id, document_type, original_filename, stored_filename, storage_path,
        mime_type, file_size_bytes, uploaded_by_role, uploaded_by_id
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
    [patientId, documentType, originalFilename, storedFilename, storagePath,
      mimeType, fileSizeBytes, uploadedByRole, uploadedById],
  );
  return result.rows[0];
}

async function listDocumentsForPatient(patientId) {
  const result = await pool.query(
    `SELECT document_id, patient_id, document_type, original_filename, mime_type,
            file_size_bytes, uploaded_by_role, uploaded_by_id, created_at
     FROM medical_documents WHERE patient_id = $1 ORDER BY created_at DESC`,
    [patientId],
  );
  return result.rows;
}

async function findDocumentById(documentId) {
  const result = await pool.query(`SELECT * FROM medical_documents WHERE document_id = $1`, [documentId]);
  return result.rows[0] || null;
}

async function attachExtractedText(documentId, extractedText) {
  await pool.query(`UPDATE medical_documents SET extracted_text = $1 WHERE document_id = $2`,
    [extractedText, documentId]);
}

module.exports = {
  addDocument,
  listDocumentsForPatient,
  findDocumentById,
  attachExtractedText,
};