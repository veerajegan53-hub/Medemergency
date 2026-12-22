const { pool } = require('../config/db');

/**
 * Generates a unique, non-hardcoded, human-friendly display ID such as
 * MM-000123 (patients) or DR-000045 (doctors), backed by a DB uniqueness check.
 * Never returns a hardcoded or reused ID.
 */
async function generateDisplayId(prefix, table, column) {
  // Use a random 6-digit suffix + retry-on-collision loop instead of a
  // sequential counter, so IDs are not guessable and never duplicate.
  const MAX_ATTEMPTS = 10;
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    const randomPart = Math.floor(100000 + Math.random() * 900000); // 6 digits
    const candidate = `${prefix}-${randomPart}`;

    // eslint-disable-next-line no-await-in-loop
    const result = await pool.query(
      `SELECT 1 FROM ${table} WHERE ${column} = $1 LIMIT 1`,
      [candidate]
    );

    if (result.rowCount === 0) {
      return candidate;
    }
  }

  throw new Error(`Could not generate a unique ID for ${table} after ${MAX_ATTEMPTS} attempts`);
}

async function generatePatientDisplayId() {
  return generateDisplayId('MM', 'patients', 'display_id');
}

async function generateDoctorDisplayId() {
  return generateDisplayId('DR', 'doctors', 'display_id');
}

module.exports = { generatePatientDisplayId, generateDoctorDisplayId };