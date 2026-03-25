/**
 * routes/courseRoutes.js
 * REST API routes for course CRUD operations.
 * All routes are protected by isAuthenticated middleware.
 */

const express = require("express");
const { isAuthenticated } = require("../middleware/authMiddleware");
const {
  getAllCourses,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse,
} = require("../controllers/courseController");

const router = express.Router();

// Apply auth middleware to all course routes
router.use(isAuthenticated);

router.get("/courses", getAllCourses); // GET  /api/courses
router.get("/course/:id", getCourseById); // GET  /api/course/:id
router.post("/course", createCourse); // POST /api/course
router.put("/course/:id", updateCourse); // PUT  /api/course/:id
router.delete("/course/:id", deleteCourse); // DELETE /api/course/:id

module.exports = router;
