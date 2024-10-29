const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();
const Joi = require("joi");
const { hashPassword } = require("../lib/crypto");
const {
  PrismaClientKnownRequestError,
} = require("@prisma/client/runtime/library");

exports.healthcheck = async (req, res, next) => {
  return res.json({
    message: "Teacher service is active!",
  });
};

// Validation schema for creating/updating parents
const teacherSchema = Joi.object({
  firstName: Joi.string().required(),
  lastName: Joi.string().required(),
  phoneNumber: Joi.string().optional(),
  subject: Joi.string().optional(),
  workingExperience: Joi.number().optional(),
  email: Joi.string().email().required(),
  password: Joi.string().required(), // The user's password
});

// Create a new parent
exports.createTeacher = async (req, res) => {
  try {
    const { role } = req._user;

    if (role !== "ADMIN") {
      res.status(401).json({ message: "Unauthorized" });
      return;
    }

    const { error, value } = teacherSchema.validate(req.body);

    if (error) {
      return res.status(400).json({ message: error.details[0].message });
    }

    const {
      firstName,
      lastName,
      phoneNumber,
      subject,
      workingExperience,
      email,
      password,
    } = value;

    // Check if the user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return res
        .status(400)
        .json({ message: "User with this email already exists." });
    }
    const hashedPassword = hashPassword(password);

    // Create a new user with the role of PARENT
    const newUser = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        role: "PARENT",
        Teacher: {
          create: {
            firstName,
            lastName,
            phoneNumber,
            subject,
            workingExperience,
          },
        },
      },
      include: { Teacher: true },
    });

    return res.status(201).json({
      message: "Teacher created successfully",
      user: { ...newUser, password },
    });
  } catch (error) {
    console.error("Error updating parent:\n\n", error);
    if (error instanceof PrismaClientKnownRequestError) {
      return res.status(500).json({ message: error.meta.cause });
    }
    return res
      .status(500)
      .json({ message: "Internal server error", error: error });
  }
};

// Get teacher by ID
exports.getTeacherById = async (req, res) => {
  try {
    const { id } = req.params;
    const teacher = await prisma.teacher.findUnique({
      where: { id: parseInt(id) },
      include: {
        courses: true,
        user: {
          select: {
            id: true,
            email: true,
            role: true,
            loginAttemptCount: true,
            lastLoginAttempt: true,
            createdAt: true,
            updatedAt: true,
          },
        },
        notifications: true,
      },
    });

    if (!teacher) {
      return res.status(404).json({ message: "Teacher not found" });
    }

    return res.status(200).json(teacher);
  } catch (error) {
    console.error("Error updating parent:\n\n", error);
    if (error instanceof PrismaClientKnownRequestError) {
      return res.status(500).json({ message: error.meta.cause });
    }
    return res
      .status(500)
      .json({ message: "Internal server error", error: err.message });
  }
};

// Update teacher details
exports.updateTeacher = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);

    const user = await prisma.teacher.findUnique({
      where: { id },
    });

    if (!user) {
      return res.status(404).json({ message: "user not found" });
    }
    const { userId } = user;

    const schema = Joi.object({
      firstName: Joi.string().optional(),
      lastName: Joi.string().optional(),
      phoneNumber: Joi.string().optional(),
      subject: Joi.string().optional(),
      workingExperience: Joi.number().optional(),
      email: Joi.string().email().optional(),
      password: Joi.string().optional(),
    });

    const { error, value } = schema.validate(req.body);

    if (error) {
      return res.status(400).json({ message: error.details[0].message });
    }

    // Prepare update data from the validated fields
    const updateData = { ...value };

    // If password is provided, hash it and update in the User model
    if (updateData.password) {
      const hashedPassword = hashPassword(updateData.password);
      // Update the password in the related User model
      await prisma.user.update({
        where: {
          id: userId,
        },
        data: {
          password: hashedPassword,
        },
      });
      delete updateData.password;
    }

    // Update the teacher record in the database
    const updatedData = await prisma.teacher.update({
      where: {
        id: parentId,
      },
      data: updateData,
    });

    if (!updatedData) {
      return res.status(404).json({ message: "Parent not found" });
    }

    res.status(200).json({
      message: "Teacher updated successfully",
      parent: updatedData,
    });
  } catch (error) {
    if (error instanceof PrismaClientKnownRequestError) {
      res.status(500).json({ message: error.meta.cause });
    }
    console.error("Error updating parent:\n\n", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

// Delete teacher
exports.deleteTeacher = async (req, res) => {
  try {
    const { id } = req.params;

    const teacher = await prisma.teacher.findUnique({
      where: { id: parseInt(id, 10) },
    });

    if (!teacher) {
      return res.status(404).json({ message: "Teacher not found" });
    }
    await prisma.user.delete({
      where: { id: parseInt(teacher.userId) },
    });

    return res.status(200).json({ message: "Teacher deleted successfully" });
  } catch (error) {
    console.error("Error updating parent:\n\n", error);
    if (error instanceof PrismaClientKnownRequestError) {
      return res.status(500).json({ message: error.meta.cause });
    }
    return res
      .status(500)
      .json({ message: "Internal server error", error: err.message });
  }
};
