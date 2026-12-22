const { AppError } = require('../middleware/errorHandler');

function requireFields(body, fields) {
  const missing = fields.filter((f) => body[f] === undefined || body[f] === null || body[f] === '');
  if (missing.length > 0) {
    throw new AppError(`Missing required field(s): ${missing.join(', ')}`, 400);
  }
}

function validatePatientRegistration(body) {
  requireFields(body, ['fullName', 'phoneNumber', 'password']);
  if (String(body.password).length < 6) {
    throw new AppError('Password must be at least 6 characters long.', 400);
  }
}

function validateDoctorRegistration(body) {
  requireFields(body, ['fullName', 'doctorNumber', 'phoneNumber', 'email', 'password']);
  if (String(body.password).length < 6) {
    throw new AppError('Password must be at least 6 characters long.', 400);
  }
}

function validateLogin(body) {
  requireFields(body, ['identifier', 'password']); // identifier = phone or email
}

module.exports = {
  validatePatientRegistration,
  validateDoctorRegistration,
  validateLogin,
};