/**
 * Load Module Dependencies.
 */
const express = require("express");

const router = express.Router();

const controller = require("../controller/teacher.controller");

const accessControl = require("../lib/accessController");

// Health check endpoint
router.get("/healthcheck", (req, res) => {
  res.json({
    message: "Teacher service is active ✅",
  });
});

// Register new teacher
router.post("/register", accessControl("ADMIN"), controller.createTeacher);

router.get(
  "/:id",
  accessControl("TEACHER", "ADMIN"),
  controller.getTeacherById
);

// Update a Teacher by ID (requires access control)
router.put("/:id", accessControl("PARENT", "ADMIN"), controller.updateTeacher);

// Delete a teacher by ID (requires access control)
router.delete("/:id", accessControl("ADMIN"), controller.deleteTeacher);

// Expose Resource Router
module.exports = router;
