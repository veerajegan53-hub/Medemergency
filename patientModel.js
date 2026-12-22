const { pool } = require('../config/db');

const PUBLIC_COLUMNS = `
  patient_id, display_id, full_name, date_of_birth, gender, phone_number,
  address, emergency_contact_name, emergency_contact_phone, email,
  preferred_language, created_at, updated_at
`;

async function createPatient({
  displayId, fullName, dateOfBirth, gender, phoneNumber, address,
  emergencyContactName, emergencyContactPhone, email, passwordHash, preferredLanguage,
}) {
  const result = await pool.query(
    `INSERT INTO patients (
        display_id, full_name, date_of_birth, gender, phone_number, address,
        emergency_contact_name, emergency_contact_phone, email, password_hash, preferred_language
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
      RETURNING ${PUBLIC_COLUMNS}`,
    [displayId, fullName, dateOfBirth || null, gender || null, phoneNumber, address || null,
      emergencyContactName || null, emergencyContactPhone || null, email || null, passwordHash,
      preferredLanguage || 'en'],
  );
  return result.rows[0];
}

async function findPatientByPhoneOrEmail(identifier) {
  const result = await pool.query(
    `SELECT * FROM patients WHERE phone_number = $1 OR email = $1 LIMIT 1`,
    [identifier],
  );
  return result.rows[0] || null;
}

async function findPatientById(patientId) {
  const result = await pool.query(
    `SELECT ${PUBLIC_COLUMNS} FROM patients WHERE patient_id = $1`,
    [patientId],
  );
  return result.rows[0] || null;
}

async function findPatientByDisplayId(displayId) {
  const result = await pool.query(
    `SELECT ${PUBLIC_COLUMNS} FROM patients WHERE display_id = $1`,
    [displayId],
  );
  return result.rows[0] || null;
}

async function updatePatientProfile(patientId, fields) {
  const allowed = ['full_name', 'date_of_birth', 'gender', 'phone_number', 'address',
    'emergency_contact_name', 'emergency_contact_phone', 'email', 'preferred_language'];
  const updates = [];
  const values = [];
  let i = 1;

  Object.entries(fields).forEach(([key, value]) => {
    if (allowed.includes(key)) {
      updates.push(`${key} = $${i}`);
      values.push(value);
      i += 1;
    }
  });

  if (updates.length === 0) return findPatientById(patientId);

  values.push(patientId);
  const result = await pool.query(
    `UPDATE patients SET ${updates.join(', ')} WHERE patient_id = $${i}
     RETURNING ${PUBLIC_COLUMNS}`,
    values,
  );
  return result.rows[0] || null;
}

module.exports = {
  createPatient,
  findPatientByPhoneOrEmail,
  findPatientById,
  findPatientByDisplayId,
  updatePatientProfile,
};