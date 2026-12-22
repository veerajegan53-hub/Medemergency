const env = require('../config/env');
const { AppError } = require('../middleware/errorHandler');

/**
 * Calls the Python FastAPI AI service to generate a clinical summary.
 * Uses the global fetch available in Node.js 18+.
 */
async function requestAiSummary({ patient, history, documents, consultations, language }) {
  const url = `${env.pythonAiUrl}/api/summary`;

  let response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        patient: {
          full_name: patient.full_name,
          date_of_birth: patient.date_of_birth,
          gender: patient.gender,
        },
        history: history.map((h) => ({ category: h.category, description: h.description, source: h.created_by_role })),
        documents: documents.map((d) => ({
          document_type: d.document_type,
          filename: d.original_filename,
          extracted_text: d.extracted_text || null,
        })),
        consultations: consultations.map((c) => ({
          notes: c.notes, diagnosis: c.diagnosis, treatment_plan: c.treatment_plan,
        })),
        language,
      }),
    });
  } catch (err) {
    throw new AppError('The AI service is currently unavailable. Please try again later.', 503);
  }

  if (!response.ok) {
    throw new AppError('The AI service could not generate a summary.', 502);
  }

  return response.json(); // { summary_text }
}

module.exports = { requestAiSummary };