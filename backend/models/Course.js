/**
 * models/Course.js
 * Mongoose schema for a course record.
 * Each course belongs to a user (via userId reference).
 */

const mongoose = require("mongoose");

const CourseSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    title: {
      type: String,
      required: [true, "Course title is required"],
      trim: true,
      maxlength: [120, "Title cannot exceed 120 characters"],
    },
    details: {
      type: String,
      required: [true, "Course details are required"],
      trim: true,
      maxlength: [500, "Details cannot exceed 500 characters"],
    },
    semester: {
      type: String,
      required: [true, "Semester is required"],
      trim: true,
    },
    enrollStatus: {
      type: String,
      enum: ["Open", "Enrolled", "Closed", "Waitlisted"],
      default: "Open",
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Course", CourseSchema);
