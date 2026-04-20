/**
 * Load Module Dependencies.
 */
const express = require("express");

const router = express.Router();

const controller = require("../controller/teacher.controller");
const { isAdmin, isAdminOrTeacher } = require("../middleware/rbac");

// Health check endpoint (no auth required)
router.get("/healthcheck", (req, res) => {
  res.json({
    message: "Teacher service is active ✅",
  });
});

// Fetch all teachers from the database (admin only)
router.get("/all", isAdmin, controller.getAllTeachers);

// Register new teacher (admin only)
router.post("/register", isAdmin, controller.createTeacher);

// Get teacher by ID (admin or teacher)
router.get("/:id", isAdminOrTeacher, controller.getTeacherById);

// Update a Teacher by ID (admin only)
router.put("/:id", isAdmin, controller.updateTeacher);

// Delete a teacher by ID (admin only)
router.delete("/:id", isAdmin, controller.deleteTeacher);

module.exports = router;
