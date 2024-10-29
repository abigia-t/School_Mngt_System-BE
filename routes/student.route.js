/**
 * Load Module Dependencies.
 */
const express = require("express");

const router = express.Router();

const controller = require("../controller/student.controller");

const accessControl = require("../lib/accessController");

// Health check endpoint
router.get("/healthcheck", (req, res) => {
  res.json({
    message: "Student service is active ✅",
  });
});

// Register new teacher
router.post("/register", accessControl("ADMIN"), controller.createStudent);

router.get(
  "/:id",
  accessControl("TEACHER", "ADMIN"),
  controller.getStudentById
);

// Update a Student by ID (requires access control)
router.put("/:id", accessControl("STUDENT", "ADMIN"), controller.updateStudent);

// Delete a Student by ID (requires access control)
router.delete("/:id", accessControl("ADMIN"), controller.deleteStudent);

module.exports = router;
