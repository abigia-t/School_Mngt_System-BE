const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();
const Joi = require("joi");
const { hashPassword } = require("../lib/crypto");
const {
  PrismaClientKnownRequestError,
} = require("@prisma/client/runtime/library");

exports.healthcheck = async (req, res, next) => {
  return res.json({
    message: "Parent service active ✅",
  });
};

// Validation schema for creating/updating parents
const parentSchema = Joi.object({
  firstName: Joi.string().required(),
  lastName: Joi.string().required(),
  phoneNumber: Joi.string().optional(),
  occupation: Joi.string().optional(),
  address: Joi.string().optional(),
  relationship: Joi.string().required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(8).required(),
});

// Create a new parent
exports.createParent = async (req, res) => {
  try {
    const { error, value } = parentSchema.validate(req.body);

    if (error) {
      return res.status(400).json({ message: error.details[0].message });
    }

    const {
      firstName,
      lastName,
      phoneNumber,
      occupation,
      address,
      relationship,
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
        Parent: {
          create: {
            firstName,
            lastName,
            phoneNumber,
            occupation,
            address,
            relationship,
          },
        },
      },
      include: { Parent: true },
    });

    return res.status(201).json({
      message: "Parent created successfully",
      user: { ...newUser, password },
    });
  } catch (err) {
    return res
      .status(500)
      .json({ message: "Internal server error", error: err.message });
  }
};

// Get parent by ID
exports.getParentById = async (req, res) => {
  try {
    const { id } = req.params;

    console.log(id);

    const parent = await prisma.parent.findUnique({
      where: { id: parseInt(id) },
      include: {
        students: true,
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

    if (!parent) {
      return res.status(404).json({ message: "Parent not found" });
    }

    return res.status(200).json(parent);
  } catch (err) {
    return res
      .status(500)
      .json({ message: "Internal server error", error: err.message });
  }
};

// Update parent details
exports.updateParent = async (req, res) => {
  try {
    const parentId = parseInt(req.params.id, 10);

    const user = await prisma.parent.findUnique({
      where: { id: parentId },
    });

    if (!user) {
      return res.status(404).json({ message: "user not found" });
    }
    const { userId } = user;

    const schema = Joi.object({
      firstName: Joi.string().optional(),
      lastName: Joi.string().optional(),
      phoneNumber: Joi.string().optional(),
      occupation: Joi.string().optional(),
      address: Joi.string().optional(),
      relationship: Joi.string().optional(),
      password: Joi.string().optional(),
      studentId: Joi.number().optional(),
    }).min(1);

    const { error, value } = schema.validate(req.body);

    if (error) {
      return res.status(400).json({ message: error.details[0].message });
    }

    // Prepare update data from the validated fields
    const updateData = { ...value };

    if (updateData.studentId) {
      const student = await prisma.student.findUnique({
        where: { id: updateData.studentId },
      });

      if (!student) {
        return res.status(404).json({ message: "Student not found" });
      }
      const updatedParent = await prisma.parent.update({
        where: {
          id: parentId,
        },
        data: {
          students: {
            connect: { id: updateData.studentId },
          },
        },
      });
      delete updateData.studentId;
    }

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

    // Update the Parent record in the database
    const updatedParent = await prisma.parent.update({
      where: {
        id: parentId,
      },
      data: { ...updateData },
    });

    if (!updatedParent) {
      return res.status(404).json({ message: "Parent not found" });
    }

    res.status(200).json({
      message: "Parent updated successfully",
      parent: updatedParent,
    });
  } catch (error) {
    console.error("Error updating parent:\n\n", error);
    if (error instanceof PrismaClientKnownRequestError) {
      return res.status(500).json({ message: error.meta.cause });
    }
    return res.status(500).json({ message: "Internal server error" });
  }
};
// Update parent details
exports.connectParentToStudent = async (req, res) => {
  try {
    const { parentId, studentId } = req.body;

    const schema = Joi.object({
      parentId: Joi.number().required(),
      studentId: Joi.number().required(),
    }).min(1);

    const { error, value } = schema.validate(req.body);

    if (error) {
      return res.status(400).json({ message: error.details[0].message });
    }

    const parent = await prisma.parent.findUnique({
      where: { id: parentId },
    });

    const student = await prisma.student.findUnique({
      where: { id: studentId },
    });

    if (!parent) {
      return res
        .status(404)
        .json({ message: `Parent with id ${parentId} could not be found!` });
    }
    if (!student) {
      return res
        .status(404)
        .json({ message: `Student with id ${parentId} could not be found!` });
    }

    // Update the Parent record in the database
    const updatedParent = await prisma.parent.update({
      where: {
        id: parentId,
      },
      data: {
        parent: {
          connect: { id: studentId },
        },
      },
    });

    if (!updatedParent) {
      return res.status(404).json({ message: "Could not update parent info!" });
    }

    res.status(200).json({
      message: "Parent connected successfully",
      parent: updatedParent,
    });
  } catch (error) {
    console.error("Error updating parent:\n\n", error);
    if (error instanceof PrismaClientKnownRequestError) {
      return res.status(500).json({ message: error.meta.cause });
    }
    return res.status(500).json({ message: "Internal server error" });
  }
};

// Delete parent
exports.deleteParent = async (req, res) => {
  try {
    const { id } = req.params;

    const parent = await prisma.parent.findUnique({
      where: { id: parseInt(id, 10) },
    });

    if (!parent) {
      return res.status(404).json({ message: "Student not found" });
    }
    await prisma.user.delete({
      where: { id: parseInt(parent.userId) },
    });

    return res.status(200).json({ message: "Parent deleted successfully" });
  } catch (err) {
    return res
      .status(500)
      .json({ message: "Internal server error", error: err.message });
  }
};
