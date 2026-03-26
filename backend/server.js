/**
 * server.js
 * Clean backend + frontend serving setup
 */

require("dotenv").config();
const express = require("express");
const session = require("express-session");
const MongoStore = require("connect-mongo").default;
const passport = require("passport");
const path = require("path");
const cors = require("cors");

const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const courseRoutes = require("./routes/courseRoutes");

require("./config/passport");

const app = express();
const PORT = process.env.PORT || 3000;

// ── Connect DB ─────────────────────────
connectDB();

// ── Middleware ─────────────────────────
app.use(
  cors({
    origin: process.env.BASE_URL || "http://localhost:3000",
    credentials: true,
  }),
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ── Session ───────────────────────────
app.use(
  session({
    secret: process.env.SESSION_SECRET || "secret",
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({
      mongoUrl: process.env.MONGODB_URI,
    }),
  }),
);

// ── Passport ──────────────────────────
app.use(passport.initialize());
app.use(passport.session());

// ── API Routes ────────────────────────
app.use("/auth", authRoutes);
app.use("/api", courseRoutes);

// ── Serve Frontend (VERY IMPORTANT) ───
app.use(express.static(path.join(__dirname, "../frontend")));

// Root → login page
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "../frontend/login.html"));
});

// ── Start Server ──────────────────────
app.listen(PORT, () => {
  console.log(`✅ Server running on http://localhost:${PORT}`);
});
