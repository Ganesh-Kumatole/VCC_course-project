/**
 * controllers/authController.js
 * Handles logout and returning current user info.
 */

// GET /auth/user — Return current session user
const getUser = (req, res) => {
  if (!req.user) {
    return res
      .status(401)
      .json({ success: false, message: "Not authenticated" });
  }
  res.json(req.user);
};

// GET /auth/logout — Destroy session and redirect to login
const logout = (req, res, next) => {
  req.logout((err) => {
    if (err) return next(err);
    req.session.destroy(() => {
      res.clearCookie("connect.sid");
      res.redirect("/login.html");
    });
  });
};

module.exports = { getUser, logout };
