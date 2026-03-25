/**
 * routes/authRoutes.js
 * Google OAuth routes and session management.
 */

const express = require("express");
const passport = require("passport");
const { getUser, logout } = require("../controllers/authController");

const router = express.Router();

// Initiate Google OAuth login
router.get(
  "/google",
  passport.authenticate("google", { scope: ["profile", "email"] }),
);

// Google OAuth callback
router.get(
  "/google/callback",
  passport.authenticate("google", {
    failureRedirect: "/login.html?error=auth_failed",
  }),
  (req, res) => {
    // Success — redirect to courses dashboard
    res.redirect("/courses.html");
  },
);

// Return current user JSON
router.get("/user", getUser);

// Logout
router.get("/logout", logout);

module.exports = router;