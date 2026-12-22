const path = require('path');
const fs = require('fs');
const documentModel = require('../models/medicalDocumentModel');
const patientModel = require('../models/patientModel');
const { AppError } = require('../middleware/errorHandler');
const asyncHandler = require('../utils/asyncHandler');
const { uploadDir } = require('../middleware/uploadMiddleware');

const VALID_TYPES = ['lab_report', 'ecg', 'scan', 'medical_report', 'prescription', 'other'];

function assertValidType(documentType) {
  if (!VALID_TYPES.includes(documentType)) {
    throw new AppError(`documentType must be one of: ${VALID_TYPES.join(', ')}`, 400);
  }
}

// Patient uploads their own document
const uploadOwnDocument = asyncHandler(async (req, res) => {
  if (!req.file) throw new AppError('No file was uploaded.', 400);
  const { documentType } = req.body;
  assertValidType(documentType);

  const document = await documentModel.addDocument({
    patientId: req.user.id,
    documentType,
    originalFilename: req.file.originalname,
    storedFilename: req.file.filename,
    storagePath: req.file.path,
    mimeType: req.file.mimetype,
    fileSizeBytes: req.file.size,
    uploadedByRole: 'patient',
    uploadedById: req.user.id,
  });

  res.status(201).json({ document: sanitize(document) });
});

const listOwnDocuments = asyncHandler(async (req, res) => {
  const documents = await documentModel.listDocumentsForPatient(req.user.id);
  res.json({ documents });
});

// Doctor uploads an ADDITIONAL document for an authorized patient (never overwrites originals)
const doctorUploadDocumentForPatient = asyncHandler(async (req, res) => {
  if (!req.file) throw new AppError('No file was uploaded.', 400);
  const { patientDisplayId } = req.params;
  const { documentType } = req.body;
  assertValidType(documentType);

  const patient = await patientModel.findPatientByDisplayId(patientDisplayId);
  if (!patient) throw new AppError('Patient not found.', 404);

  const document = await documentModel.addDocument({
    patientId: patient.patient_id,
    documentType,
    originalFilename: req.file.originalname,
    storedFilename: req.file.filename,
    storagePath: req.file.path,
    mimeType: req.file.mimetype,
    fileSizeBytes: req.file.size,
    uploadedByRole: 'doctor',
    uploadedById: req.user.id,
  });

  res.status(201).json({ document: sanitize(document) });
});

// Download/view a document — only the owning patient or an authorized doctor may fetch the file.
// Authorization for doctors is enforced by requiring the doctor to have scanned/been granted
// access first (checked at the route layer via requireAuth + role, and access_records audit).
const downloadDocument = asyncHandler(async (req, res) => {
  const { documentId } = req.params;
  const document = await documentModel.findDocumentById(documentId);
  if (!document) throw new AppError('Document not found.', 404);

  if (req.user.role === 'patient' && document.patient_id !== req.user.id) {
    throw new AppError('You are not authorized to view this document.', 403);
  }
  // Doctors reach this route only through the authorized patient-record flow (see doctorRoutes).

  const absolutePath = path.resolve(document.storage_path);
  if (!fs.existsSync(absolutePath)) {
    throw new AppError('File is missing from storage.', 404);
  }
  res.sendFile(absolutePath);
});

function sanitize(document) {
  const { storage_path, ...rest } = document;
  return rest;
}

module.exports = {
  uploadOwnDocument, listOwnDocuments, doctorUploadDocumentForPatient, downloadDocument,
};