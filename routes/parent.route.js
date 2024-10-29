/**
 * Load Module Dependencies.
 */
const express = require("express");

const router = express.Router();

const ParentController = require("../controller/parent_controller");

const accessControl = require("../lib/accessController");

// Health check endpoint
router.get("/healthcheck", (req, res) => {
  res.json({
    message: "Parent service is active ✅",
  });
});

// Register new parent
router.post("/register", accessControl("ADMIN"), ParentController.createParent);

router.get("/:id", accessControl("ADMIN"), ParentController.getParentById);

// Update a parent by ID (requires access control)
router.post(
  "/assign-student",
  accessControl("ADMIN"),
  ParentController.connectParentToStudent
);

// Update a parent by ID (requires access control)
router.put("/:id", accessControl("ADMIN"), ParentController.updateParent);

// Delete a parent by ID (requires access control)
router.delete("/:id", accessControl("ADMIN"), ParentController.deleteParent);

// Expose Resource Router
module.exports = router;
