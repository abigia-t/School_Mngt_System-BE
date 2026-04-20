/**
 * Load Module Dependencies.
 */
const express = require("express");

const router = express.Router();

const ParentController = require("../controller/parent_controller");
const { isAdmin, isAdminOrParent } = require("../middleware/rbac");

// Health check endpoint (no auth required)
router.get("/healthcheck", (req, res) => {
  res.json({
    message: "Parent service is active ✅",
  });
});

// Register new parent (admin only)
router.post("/register", isAdmin, ParentController.createParent);

// Get parent by ID (admin or parent)
router.get("/:id", isAdminOrParent, ParentController.getParentById);

// Assign student to parent (admin only)
router.post("/assign-student", isAdmin, ParentController.connectParentToStudent);

// Update a parent by ID (admin only)
router.put("/:id", isAdmin, ParentController.updateParent);

// Delete a parent by ID (admin only)
router.delete("/:id", isAdmin, ParentController.deleteParent);

// Expose Resource Router
module.exports = router;
