const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

// Create a notification
exports.createNotification = async (req, res) => {
  try {
    const {
      notificationType,
      notificationDescription,
      isApproved,
      parentId,
      teacherId,
    } = req.body;

    // Validate parent existence
    const parent = await prisma.parent.findUnique({ where: { id: parentId } });
    if (!parent) {
      return res.status(404).json({ message: "Parent not found" });
    }

    // Create the notification
    const notification = await prisma.notification.create({
      data: {
        notificationType,
        notificationDescription,
        isApproved,
        parent: { connect: { id: parentId } },
        ...(teacherId && { teacher: { connect: { id: teacherId } } }), // Optional connection to Teacher
      },
    });

    res
      .status(201)
      .json({ message: "Notification created successfully", notification });
  } catch (error) {
    console.error("Error creating notification:", error);
    res
      .status(500)
      .json({ message: "Internal server error", error: error.message });
  }
};

// Get all notifications
exports.getAllNotifications = async (req, res) => {
  try {
    const notifications = await prisma.notification.findMany();
    res.status(200).json({ notifications });
  } catch (error) {
    console.error("Error fetching notifications:", error);
    res
      .status(500)
      .json({ message: "Internal server error", error: error.message });
  }
};

// Update a notification
exports.updateNotification = async (req, res) => {
  try {
    const { id } = req.params;
    const { notificationType, notificationDescription, isApproved } = req.body;

    const notification = await prisma.notification.update({
      where: { id: parseInt(id, 10) },
      data: {
        notificationType,
        notificationDescription,
        isApproved,
      },
    });

    res
      .status(200)
      .json({ message: "Notification updated successfully", notification });
  } catch (error) {
    console.error("Error updating notification:", error);
    res
      .status(500)
      .json({ message: "Internal server error", error: error.message });
  }
};

// Delete a notification
exports.deleteNotification = async (req, res) => {
  try {
    const { id } = req.params;

    await prisma.notification.delete({
      where: { id: parseInt(id, 10) },
    });

    res.status(200).json({ message: "Notification deleted successfully" });
  } catch (error) {
    console.error("Error deleting notification:", error);
    res
      .status(500)
      .json({ message: "Internal server error", error: error.message });
  }
};
