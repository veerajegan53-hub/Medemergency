const qrModel = require('../models/qrModel');
const patientModel = require('../models/patientModel');
const historyModel = require('../models/medicalHistoryModel');
const documentModel = require('../models/medicalDocumentModel');
const consultationModel = require('../models/consultationModel');
const aiSummaryModel = require('../models/aiSummaryModel');
const accessRecordModel = require('../models/accessRecordModel');
const { AppError } = require('../middleware/errorHandler');
const asyncHandler = require('../utils/asyncHandler');

/**
 * Doctor scans a patient's QR. The QR encodes ONLY an opaque token.
 * Backend resolves token -> patient_id, verifies the doctor is authenticated,
 * logs an access record, and returns the Patient ID + basic profile so the
 * doctor can proceed to the full record view below.
 */
const scanQrToken = asyncHandler(async (req, res) => {
  const { qrToken } = req.body;
  if (!qrToken) throw new AppError('qrToken is required.', 400);

  const mapping = await qrModel.findByToken(qrToken);
  if (!mapping) {
    throw new AppError('Invalid or inactive QR code.', 404);
  }

  const patient = await patientModel.findPatientById(mapping.patient_id);
  if (!patient) throw new AppError('Patient record not found.', 404);

  await accessRecordModel.logAccess({
    patientId: patient.patient_id,
    doctorId: req.user.id,
    accessType: 'qr_scan',
    accessStatus: 'granted',
  });

  res.json({ patient });
});

/**
 * Full authorized record view for a patient, identified by display_id
 * (the doctor must have already resolved this via scanQrToken in the UI flow).
 * Every fetch here is logged and pulls straight from PostgreSQL — no cached
 * or hardcoded data.
 */
const getAuthorizedPatientRecord = asyncHandler(async (req, res) => {
  const { patientDisplayId } = req.params;

  const patient = await patientModel.findPatientByDisplayId(patientDisplayId);
  if (!patient) throw new AppError('Patient not found.', 404);

  await accessRecordModel.logAccess({
    patientId: patient.patient_id,
    doctorId: req.user.id,
    accessType: 'view_record',
    accessStatus: 'granted',
  });

  const [history, documents, consultations, summary] = await Promise.all([
    historyModel.listHistoryForPatient(patient.patient_id),
    documentModel.listDocumentsForPatient(patient.patient_id),
    consultationModel.listConsultationsForPatient(patient.patient_id),
    aiSummaryModel.getLatestSummary(patient.patient_id, patient.preferred_language || 'en'),
  ]);

  res.json({ patient, history, documents, consultations, aiSummary: summary });
});

const addConsultationForPatient = asyncHandler(async (req, res) => {
  const { patientDisplayId } = req.params;
  const { notes, diagnosis, treatmentPlan } = req.body;
  if (!notes) throw new AppError('notes is required.', 400);

  const patient = await patientModel.findPatientByDisplayId(patientDisplayId);
  if (!patient) throw new AppError('Patient not found.', 404);

  const consultation = await consultationModel.addConsultation({
    patientId: patient.patient_id,
    doctorId: req.user.id,
    notes,
    diagnosis,
    treatmentPlan,
  });

  await accessRecordModel.logAccess({
    patientId: patient.patient_id,
    doctorId: req.user.id,
    accessType: 'add_consultation',
    accessStatus: 'granted',
  });

  res.status(201).json({ consultation });
});

const getOwnAccessHistory = asyncHandler(async (req, res) => {
  const records = await accessRecordModel.listAccessForDoctor(req.user.id);
  res.json({ records });
});

module.exports = {
  scanQrToken, getAuthorizedPatientRecord, addConsultationForPatient, getOwnAccessHistory,
};