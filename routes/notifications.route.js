const express = require("express");
const router = express.Router();
const notificationController = require("../controller/notifications.controller");

// Notification Routes
router.post("/notifications", notificationController.createNotification);
router.get("/notifications", notificationController.getAllNotifications);
router.put("/notifications/:id", notificationController.updateNotification);
router.delete("/notifications/:id", notificationController.deleteNotification);

module.exports = router;
