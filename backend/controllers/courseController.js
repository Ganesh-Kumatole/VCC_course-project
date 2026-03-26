/**
 * controllers/courseController.js
 * Handles all CRUD operations for courses.
 * All operations are scoped to the authenticated user's courses only.
 */

const Course = require("../models/Course");

// GET /api/courses — Get all courses for logged-in user
const getAllCourses = async (req, res) => {
  try {
    const courses = await Course.find({ userId: req.user._id }).sort({
      createdAt: -1,
    });
    res.json(courses);
  } catch (err) {
    res
      .status(500)
      .json({ success: false, message: "Server error fetching courses" });
  }
};

// GET /api/course/:id — Get single course by ID
const getCourseById = async (req, res) => {
  try {
    const course = await Course.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });
    if (!course) {
      return res
        .status(404)
        .json({ success: false, message: "Course not found" });
    }
    res.json(course);
  } catch (err) {
    res
      .status(500)
      .json({ success: false, message: "Server error fetching course" });
  }
};

// POST /api/course — Create a new course
const createCourse = async (req, res) => {
  try {
    const { title, details, semester, enrollStatus } = req.body;

    // Validate required fields
    if (!title || !details || !semester) {
      return res.status(400).json({
        success: false,
        message: "title, details, and semester are required",
      });
    }

    const course = await Course.create({
      userId: req.user._id,
      title: title.trim(),
      details: details.trim(),
      semester: semester.trim(),
      enrollStatus: enrollStatus || "Open",
    });

    res.status(201).json({ success: true, course });
  } catch (err) {
    if (err.name === "ValidationError") {
      return res.status(400).json({ success: false, message: err.message });
    }
    res
      .status(500)
      .json({ success: false, message: "Server error creating course" });
  }
};

// PUT /api/course/:id — Update an existing course
const updateCourse = async (req, res) => {
  try {
    const { title, details, semester, enrollStatus } = req.body;

    if (!title || !details || !semester) {
      return res.status(400).json({
        success: false,
        message: "title, details, and semester are required",
      });
    }

    const course = await Course.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      {
        title: title.trim(),
        details: details.trim(),
        semester: semester.trim(),
        enrollStatus: enrollStatus || "Open",
      },
      { new: true, runValidators: true },
    );

    if (!course) {
      return res
        .status(404)
        .json({ success: false, message: "Course not found" });
    }

    res.json({ success: true, course });
  } catch (err) {
    if (err.name === "ValidationError") {
      return res.status(400).json({ success: false, message: err.message });
    }
    res
      .status(500)
      .json({ success: false, message: "Server error updating course" });
  }
};

// DELETE /api/course/:id — Delete a course
const deleteCourse = async (req, res) => {
  try {
    const course = await Course.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!course) {
      return res
        .status(404)
        .json({ success: false, message: "Course not found" });
    }

    res.json({ success: true, message: "Course deleted successfully" });
  } catch (err) {
    res
      .status(500)
      .json({ success: false, message: "Server error deleting course" });
  }
};

module.exports = {
  getAllCourses,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse,
};
