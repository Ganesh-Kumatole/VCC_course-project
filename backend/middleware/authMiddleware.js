/**
 * middleware/authMiddleware.js
 * Protects routes that require authentication.
 * Returns 401 if user is not logged in via session.
 */

const isAuthenticated = (req, res, next) => {
  if (req.isAuthenticated && req.isAuthenticated()) {
    return next();
  }
  return res
    .status(401)
    .json({ success: false, message: "Unauthorized. Please log in." });
};

module.exports = { isAuthenticated };
