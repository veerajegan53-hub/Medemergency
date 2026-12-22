const { verifyToken } = require('../utils/authUtils');

/**
 * Verifies the Authorization: Bearer <token> header and attaches
 * req.user = { id, role } on success. Rejects otherwise.
 */
function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ error: 'Authentication required.' });
  }

  try {
    const decoded = verifyToken(token);
    req.user = decoded; // { id, role }
    return next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired session. Please log in again.' });
  }
}

/**
 * Restricts a route to one or more roles. Use AFTER requireAuth.
 */
function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: 'You are not authorized to access this resource.' });
    }
    return next();
  };
}

module.exports = { requireAuth, requireRole };