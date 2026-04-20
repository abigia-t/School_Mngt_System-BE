/**
 * Load Module Dependencies.
 */
const express = require("express");

const router = express.Router();

const controller = require("../controller/student.controller");
const { isAdmin, isAdminOrTeacher } = require("../middleware/rbac");

// Health check endpoint (no auth required)
router.get("/healthcheck", (req, res) => {
  res.json({
    message: "Student service is active ✅",
  });
});

// Register new student (admin only)
router.post("/register", isAdmin, controller.createStudent);

// Get student by ID (admin or teacher)
router.get("/:id", isAdminOrTeacher, controller.getStudentById);

// Update a Student by ID (admin only)
router.put("/:id", isAdmin, controller.updateStudent);

// Delete a Student by ID (admin only)
router.delete("/:id", isAdmin, controller.deleteStudent);

module.exports = router;
