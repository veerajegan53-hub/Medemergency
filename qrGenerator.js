const crypto = require('crypto');
const QRCode = require('qrcode');

/**
 * Generates a secure, opaque random token. This token — NOT any medical
 * data or the raw patient_id — is what gets encoded into the QR image.
 */
function generateSecureQrToken() {
  return crypto.randomBytes(24).toString('hex'); // 48-char opaque token
}

/**
 * Renders a QR code PNG (as a data URL) for a given secure token.
 * The QR payload is only the token — resolving it to a patient happens
 * strictly on the backend via the qr_mapping table.
 */
async function renderQrDataUrl(qrToken) {
  const payload = JSON.stringify({ type: 'medmango_patient_qr', token: qrToken });
  return QRCode.toDataURL(payload, { errorCorrectionLevel: 'M', margin: 2, width: 320 });
}

module.exports = { generateSecureQrToken, renderQrDataUrl };