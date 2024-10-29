const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

// Create a grade
exports.createGrade = async (req, res) => {
  try {
    const { gradename, description, year, enabled, isDeleted } = req.body;

    const grade = await prisma.grade.create({
      data: {
        gradename,
        description,
        year,
        enabled,
        isDeleted,
      },
    });

    res.status(201).json({ message: "Grade created successfully", grade });
  } catch (error) {
    console.error("Error creating grade:", error);
    res
      .status(500)
      .json({ message: "Internal server error", error: error.message });
  }
};

// Get all grades
exports.getAllGrades = async (req, res) => {
  try {
    const grades = await prisma.grade.findMany();
    res.status(200).json({ grades });
  } catch (error) {
    console.error("Error fetching grades:", error);
    res
      .status(500)
      .json({ message: "Internal server error", error: error.message });
  }
};

// Update a grade
exports.updateGrade = async (req, res) => {
  try {
    const { id } = req.params;
    const { gradename, description, year, enabled, isDeleted } = req.body;

    const grade = await prisma.grade.update({
      where: { id: id },
      data: {
        gradename,
        description,
        year,
        enabled,
        isDeleted,
      },
    });

    res.status(200).json({ message: "Grade updated successfully", grade });
  } catch (error) {
    console.error("Error updating grade:", error);
    res
      .status(500)
      .json({ message: "Internal server error", error: error.message });
  }
};

// Delete a grade
exports.deleteGrade = async (req, res) => {
  try {
    const { id } = req.params;

    await prisma.grade.delete({
      where: { id: id },
    });

    res.status(200).json({ message: "Grade deleted successfully" });
  } catch (error) {
    console.error("Error deleting grade:", error);
    res
      .status(500)
      .json({ message: "Internal server error", error: error.message });
  }
};
