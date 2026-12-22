const patientModel = require('../models/patientModel');
const doctorModel = require('../models/doctorModel');
const qrModel = require('../models/qrModel');
const { hashPassword, verifyPassword, signToken } = require('../utils/authUtils');
const { generatePatientDisplayId, generateDoctorDisplayId } = require('../utils/idGenerator');
const { generateSecureQrToken } = require('../utils/qrGenerator');
const {
  validatePatientRegistration, validateDoctorRegistration, validateLogin,
} = require('../validators/authValidators');
const { AppError } = require('../middleware/errorHandler');
const asyncHandler = require('../utils/asyncHandler');

// ---------- Patient ----------

const registerPatient = asyncHandler(async (req, res) => {
  validatePatientRegistration(req.body);
  const {
    fullName, dateOfBirth, gender, phoneNumber, address,
    emergencyContactName, emergencyContactPhone, email, password, preferredLanguage,
  } = req.body;

  const existing = await patientModel.findPatientByPhoneOrEmail(phoneNumber);
  if (existing) {
    throw new AppError('An account with this phone number already exists.', 409);
  }
  if (email) {
    const existingEmail = await patientModel.findPatientByPhoneOrEmail(email);
    if (existingEmail) {
      throw new AppError('An account with this email already exists.', 409);
    }
  }

  const displayId = await generatePatientDisplayId();
  const passwordHash = await hashPassword(password);

  const patient = await patientModel.createPatient({
    displayId, fullName, dateOfBirth, gender, phoneNumber, address,
    emergencyContactName, emergencyContactPhone, email, passwordHash, preferredLanguage,
  });

  // Every patient gets exactly one QR mapping at registration time.
  const qrToken = generateSecureQrToken();
  await qrModel.createQrMapping(patient.patient_id, qrToken);

  const token = signToken({ id: patient.patient_id, role: 'patient' });

  res.status(201).json({ token, patient });
});

const loginPatient = asyncHandler(async (req, res) => {
  validateLogin(req.body);
  const { identifier, password } = req.body;

  const patient = await patientModel.findPatientByPhoneOrEmail(identifier);
  if (!patient) {
    throw new AppError('Invalid phone/email or password.', 401);
  }

  const valid = await verifyPassword(password, patient.password_hash);
  if (!valid) {
    throw new AppError('Invalid phone/email or password.', 401);
  }

  const token = signToken({ id: patient.patient_id, role: 'patient' });
  delete patient.password_hash;

  res.json({ token, patient });
});

// ---------- Doctor ----------

const registerDoctor = asyncHandler(async (req, res) => {
  validateDoctorRegistration(req.body);
  const {
    fullName, doctorNumber, phoneNumber, email, specialization, hospitalOrClinic, password,
  } = req.body;

  const existing = await doctorModel.findDoctorByPhoneOrEmail(email);
  if (existing) {
    throw new AppError('An account with this email already exists.', 409);
  }

  const displayId = await generateDoctorDisplayId();
  const passwordHash = await hashPassword(password);

  const doctor = await doctorModel.createDoctor({
    displayId, fullName, doctorNumber, phoneNumber, email, specialization,
    hospitalOrClinic, passwordHash,
  });

  const token = signToken({ id: doctor.doctor_id, role: 'doctor' });
  res.status(201).json({ token, doctor });
});

const loginDoctor = asyncHandler(async (req, res) => {
  validateLogin(req.body);
  const { identifier, password } = req.body;

  const doctor = await doctorModel.findDoctorByPhoneOrEmail(identifier);
  if (!doctor) {
    throw new AppError('Invalid email or password.', 401);
  }

  const valid = await verifyPassword(password, doctor.password_hash);
  if (!valid) {
    throw new AppError('Invalid email or password.', 401);
  }

  const token = signToken({ id: doctor.doctor_id, role: 'doctor' });
  delete doctor.password_hash;

  res.json({ token, doctor });
});

const me = asyncHandler(async (req, res) => {
  if (req.user.role === 'patient') {
    const patient = await patientModel.findPatientById(req.user.id);
    if (!patient) throw new AppError('Patient not found.', 404);
    return res.json({ role: 'patient', profile: patient });
  }
  const doctor = await doctorModel.findDoctorById(req.user.id);
  if (!doctor) throw new AppError('Doctor not found.', 404);
  return res.json({ role: 'doctor', profile: doctor });
});

module.exports = {
  registerPatient, loginPatient, registerDoctor, loginDoctor, me,
};