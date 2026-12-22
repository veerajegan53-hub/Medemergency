const historyModel = require('../models/medicalHistoryModel');
const patientModel = require('../models/patientModel');
const { AppError } = require('../middleware/errorHandler');
const asyncHandler = require('../utils/asyncHandler');

const VALID_CATEGORIES = ['disease', 'allergy', 'medication', 'treatment', 'other'];

function assertValidCategory(category) {
  if (!VALID_CATEGORIES.includes(category)) {
    throw new AppError(`category must be one of: ${VALID_CATEGORIES.join(', ')}`, 400);
  }
}

// Patient adds their own history entry
const addOwnHistory = asyncHandler(async (req, res) => {
  const { category, description } = req.body;
  if (!description) throw new AppError('description is required.', 400);
  assertValidCategory(category);

  const entry = await historyModel.addHistoryEntry({
    patientId: req.user.id,
    category,
    description,
    createdByRole: 'patient',
    createdById: req.user.id,
  });
  res.status(201).json({ entry });
});

const listOwnHistory = asyncHandler(async (req, res) => {
  const entries = await historyModel.listHistoryForPatient(req.user.id);
  res.json({ entries });
});

const updateOwnHistory = asyncHandler(async (req, res) => {
  const { historyId } = req.params;
  const { category, description } = req.body;
  if (category) assertValidCategory(category);

  const updated = await historyModel.updateOwnHistoryEntry(historyId, req.user.id, { category, description });
  if (!updated) {
    throw new AppError('Entry not found, or it was added by a doctor and cannot be edited by the patient.', 404);
  }
  res.json({ entry: updated });
});

// Doctor adds a SEPARATE history entry for an authorized patient (never overwrites patient entries)
const doctorAddHistoryForPatient = asyncHandler(async (req, res) => {
  const { patientDisplayId } = req.params;
  const { category, description } = req.body;
  if (!description) throw new AppError('description is required.', 400);
  assertValidCategory(category);

  const patient = await patientModel.findPatientByDisplayId(patientDisplayId);
  if (!patient) throw new AppError('Patient not found.', 404);

  const entry = await historyModel.addHistoryEntry({
    patientId: patient.patient_id,
    category,
    description,
    createdByRole: 'doctor',
    createdById: req.user.id,
  });
  res.status(201).json({ entry });
});

module.exports = {
  addOwnHistory, listOwnHistory, updateOwnHistory, doctorAddHistoryForPatient,
};