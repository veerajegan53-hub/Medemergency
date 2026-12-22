const patientModel = require('../models/patientModel');
const qrModel = require('../models/qrModel');
const { renderQrDataUrl } = require('../utils/qrGenerator');
const { AppError } = require('../middleware/errorHandler');
const asyncHandler = require('../utils/asyncHandler');

const getOwnProfile = asyncHandler(async (req, res) => {
  const patient = await patientModel.findPatientById(req.user.id);
  if (!patient) throw new AppError('Patient not found.', 404);
  res.json({ patient });
});

const updateOwnProfile = asyncHandler(async (req, res) => {
  const allowedFields = ['fullName', 'dateOfBirth', 'gender', 'phoneNumber', 'address',
    'emergencyContactName', 'emergencyContactPhone', 'email', 'preferredLanguage'];
  const fieldMap = {
    fullName: 'full_name', dateOfBirth: 'date_of_birth', gender: 'gender',
    phoneNumber: 'phone_number', address: 'address',
    emergencyContactName: 'emergency_contact_name', emergencyContactPhone: 'emergency_contact_phone',
    email: 'email', preferredLanguage: 'preferred_language',
  };

  const updates = {};
  allowedFields.forEach((field) => {
    if (req.body[field] !== undefined) {
      updates[fieldMap[field]] = req.body[field];
    }
  });

  const patient = await patientModel.updatePatientProfile(req.user.id, updates);
  if (!patient) throw new AppError('Patient not found.', 404);
  res.json({ patient });
});

const getOwnQrCode = asyncHandler(async (req, res) => {
  const mapping = await qrModel.findByPatientId(req.user.id);
  if (!mapping) throw new AppError('QR code not found for this patient.', 404);

  const qrImageDataUrl = await renderQrDataUrl(mapping.qr_token);
  res.json({ qrImageDataUrl });
});

module.exports = { getOwnProfile, updateOwnProfile, getOwnQrCode };