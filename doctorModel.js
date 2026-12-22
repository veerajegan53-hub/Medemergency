const { pool } = require('../config/db');

const PUBLIC_COLUMNS = `
  doctor_id, display_id, full_name, doctor_number, phone_number, email,
  specialization, hospital_or_clinic, created_at, updated_at
`;

async function createDoctor({
  displayId, fullName, doctorNumber, phoneNumber, email, specialization,
  hospitalOrClinic, passwordHash,
}) {
  const result = await pool.query(
    `INSERT INTO doctors (
        display_id, full_name, doctor_number, phone_number, email,
        specialization, hospital_or_clinic, password_hash
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
      RETURNING ${PUBLIC_COLUMNS}`,
    [displayId, fullName, doctorNumber, phoneNumber, email, specialization || null,
      hospitalOrClinic || null, passwordHash],
  );
  return result.rows[0];
}

async function findDoctorByPhoneOrEmail(identifier) {
  const result = await pool.query(
    `SELECT * FROM doctors WHERE phone_number = $1 OR email = $1 LIMIT 1`,
    [identifier],
  );
  return result.rows[0] || null;
}

async function findDoctorById(doctorId) {
  const result = await pool.query(
    `SELECT ${PUBLIC_COLUMNS} FROM doctors WHERE doctor_id = $1`,
    [doctorId],
  );
  return result.rows[0] || null;
}

module.exports = { createDoctor, findDoctorByPhoneOrEmail, findDoctorById };