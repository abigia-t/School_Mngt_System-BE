const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();
const Joi = require("joi");
const { hashPassword } = require("../lib/crypto");
const {
  PrismaClientKnownRequestError,
} = require("@prisma/client/runtime/library");

exports.healthcheck = async (req, res, next) => {
  return res.json({
    message: "Student service is active!",
  });
};

const studentSchema = Joi.object({
  firstName: Joi.string().required(),
  lastName: Joi.string().required(),
  grandFatherName: Joi.string().optional().allow(null),
  phoneNumber: Joi.string().optional().allow(null),
  email: Joi.string().email().required(),
  password: Joi.string().required(),
  address: Joi.string().optional().allow(null),
  contactName: Joi.string().optional().allow(null),
  age: Joi.number().optional().allow(null),
  gender: Joi.string().optional().allow(null),
  year: Joi.number().required(),
  gradeId: Joi.string().optional(),
});

// Create a new student
exports.createStudent = async (req, res) => {
  try {
    const { error, value } = studentSchema.validate(req.body);

    if (error) {
      return res.status(400).json({ message: error.details[0].message });
    }

    const {
      email,
      password,
      firstName,
      lastName,
      grandFatherName,
      phoneNumber,
      address,
      contactName,
      age,
      gender,
      year,
      gradeId,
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

    const hashedPassword = await hashPassword(password);

    // Create a new user with the role of STUDENT
    const newUser = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        role: "STUDENT",
        Student: {
          create: {
            firstName,
            lastName,
            grandFatherName,
            phoneNumber,
            address,
            contactName,
            age,
            gender,
            year,
            gradeId,
          },
        },
      },
      include: { Student: true },
    });

    return res.status(201).json({
      message: "Student created successfully",
      user: { ...newUser, password: undefined }, // Don't return password
    });
  } catch (error) {
    console.error("Error creating student:\n\n", error);
    if (error instanceof PrismaClientKnownRequestError) {
      return res.status(500).json({ message: error.meta.cause });
    }
    return res
      .status(500)
      .json({ message: "Internal server error", error: error });
  }
};

// Get student by ID
exports.getStudentById = async (req, res) => {
  try {
    const { id } = req.params;
    const student = await prisma.student.findUnique({
      where: { id: parseInt(id) },
      include: {
        grade: true,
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
      },
    });

    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    return res.status(200).json(student);
  } catch (error) {
    console.error("Error updating student:\n\n", error);
    if (error instanceof PrismaClientKnownRequestError) {
      return res.status(500).json({ message: error.meta.cause });
    }
    return res
      .status(500)
      .json({ message: "Internal server error", error: error.message });
  }
};

// Update Student

exports.updateStudent = async (req, res) => {
  // Schema for student update validation (all fields optional)
  const studentUpdateSchema = Joi.object({
    email: Joi.string().email().optional(),
    password: Joi.string().min(6).optional(),
    firstName: Joi.string().optional(),
    lastName: Joi.string().optional(),
    grandFatherName: Joi.string().optional().allow(null),
    phoneNumber: Joi.string().optional().allow(null),
    address: Joi.string().optional().allow(null),
    contactName: Joi.string().optional().allow(null),
    age: Joi.number().optional().allow(null),
    gender: Joi.string().optional().allow(null),
    year: Joi.number().optional(),
    parentId: Joi.number().optional(),
    gradeId: Joi.string().optional(),
  }).min(1);

  try {
    const studentId = parseInt(req.params.id, 10);

    const { error, value } = studentUpdateSchema.validate(req.body);

    if (error) {
      return res.status(400).json({ message: error.details[0].message });
    }

    const {
      email,
      password,
      firstName,
      lastName,
      grandFatherName,
      phoneNumber,
      address,
      contactName,
      age,
      gender,
      year,
      parentId,
      gradeId,
    } = value;

    const existingStudent = await prisma.student.findUnique({
      where: { id: studentId },
    });
    if (!existingStudent) {
      return res.status(404).json({ message: "Student not found" });
    }

    // Check if email is provided and verify if another user has the same email
    if (email) {
      const existingUserWithEmail = await prisma.user.findUnique({
        where: { email },
      });
      if (
        existingUserWithEmail &&
        existingUserWithEmail.id !== existingStudent.userId
      ) {
        return res
          .status(400)
          .json({ message: "Email is already in use by another user." });
      }
    }

    // Hash the password if provided
    let updateData = { ...value };
    if (password) {
      updateData.password = await hashPassword(password);
    }

    // Check if the parent exists if parentId is provided
    if (parentId) {
      const parent = await prisma.parent.findUnique({
        where: { id: parentId },
      });
      if (!parent) {
        return res.status(404).json({ message: "Parent not found" });
      }
    }

    // Update user information
    await prisma.user.update({
      where: { id: existingStudent.userId },
      data: {
        email,
        password: updateData.password,
      },
    });

    // Remove password from updateData as it belongs to the User model, not the Student model
    delete updateData.password;
    delete updateData.email; // Also remove email, as it belongs to the User

    // Update the Student record
    const updatedStudent = await prisma.student.update({
      where: { id: studentId },
      data: {
        firstName,
        lastName,
        grandFatherName,
        phoneNumber,
        address,
        contactName,
        age,
        gender,
        year,
        gradeId,
        parent: parentId ? { connect: { id: parentId } } : undefined, // Only update parent if parentId is provided
      },
    });

    return res.status(200).json({
      message: "Student updated successfully",
      student: { ...updatedStudent, password: undefined },
    });
  } catch (error) {
    console.error("Error updating student:", error);
    if (error instanceof PrismaClientKnownRequestError) {
      return res.status(500).json({ message: error.meta.cause });
    }
    return res
      .status(500)
      .json({ message: "Internal server error", error: error.message });
  }
};

// Delete
exports.deleteStudent = async (req, res) => {
  try {
    const { id } = req.params;

    const student = await prisma.student.findUnique({
      where: { id: parseInt(id, 10) },
    });

    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }
    await prisma.user.delete({
      where: { id: parseInt(student.userId) },
    });

    return res.status(200).json({ message: "Student deleted successfully" });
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
