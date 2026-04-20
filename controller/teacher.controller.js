const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();
const Joi = require("joi");
const multer = require("multer");
const admin = require("../config/fir-authentication-60a25-firebase-adminsdk-4z2wj-9775ab93c3.json"); 
const { hashPassword } = require("../lib/crypto");
const EventEmitter = require("events").EventEmitter;
const {
  PrismaClientKnownRequestError,
} = require("@prisma/client/runtime/library");


exports.healthcheck = async (req, res, next) => {
  return res.json({
    message: "Teacher service is active!",
  });
};

// Fetch all teachers
exports.getAllTeachers = async (req, res) => {
  try {
    const teachers = await prisma.teacher.findMany({
      include: {
        user: {
          select: {
            id: true,
            email: true,
            role: true,
          },
        },
      },
    });

    if (!teachers || teachers.length === 0) {
      return res.status(404).json({ message: "No teachers found" });
    }

    // Encode photos in Base64
    const teachersWithPhotos = teachers.map((teacher) => {
      let photoBase64 = null;
      if (teacher.photo && Buffer.isBuffer(teacher.photo)) {
        photoBase64 = `data:image/png;base64,${teacher.photo.toString("base64")}`;
      }

      return {
        ...teacher,
        photo: photoBase64,
      };
    });

    return res.status(200).json({
      message: "Teachers fetched successfully",
      teachers: teachersWithPhotos,
    });
  } catch (error) {
    console.error("Error fetching teachers:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};


// // Helper function to determine MIME type dynamically
// const getImageMimeType = (buffer) => {
//   const pngHeader = Buffer.from([0x89, 0x50, 0x4e, 0x47]);
//   const jpegHeader = Buffer.from([0xff, 0xd8, 0xff]);

//   if (buffer.slice(0, 4).equals(pngHeader)) return "png";
//   if (buffer.slice(0, 3).equals(jpegHeader)) return "jpeg";

//   return "unknown";
// };




// Validation schema for creating/updating parents
const teacherSchema = Joi.object({
  firstName: Joi.string().required(),
  lastName: Joi.string().required(),
  phoneNumber: Joi.string().optional(),
  subject: Joi.string().optional(),
  workingExperience: Joi.number().optional(),
  email: Joi.string().email().required(),
  password: Joi.string().required(),
  username: Joi.string().required(), // The user's password
  photo: Joi.string().optional(),
});


// Create a new teacher with temporary password
exports.createTeacher = async (req, res) => {
  try {
    const TeacherService = require("../services/teacher.service");
    const teacherService = new TeacherService(prisma, prisma, {});

    const { error } = teacherSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ message: error.details[0].message });
    }

    const teacher = await teacherService.createTeacher(req.body);

    return res.status(201).json({
      message: "Teacher created successfully. Temporary password sent to email.",
      teacher: {
        id: teacher.id,
        email: teacher.email,
        firstName: teacher.firstName,
        lastName: teacher.lastName,
        username: teacher.username,
        emailSent: teacher.emailSent,
      },
    });
  } catch (error) {
    console.error("Error creating teacher:", error);
    return res.status(500).json({
      message: error.message || "Internal server error during teacher creation",
    });
  }
};


// Get teacher by ID
exports.getTeacherById = async (req, res) => {
  try {
    const { id } = req.params;
    const teachers = await prisma.teacher.findMany({
      include: {
        user: {
          select: {
            id: true,
            email: true,
            role: true,
          },
        },
        courses: true, // Include only if necessary
      },
    });
    

    if (!teacher) {
      return res.status(404).json({ message: "Teacher not found" });
    }

    return res.status(200).json(teacher);
  } catch (error) {
    console.error("Error updating teacher:\n\n", error);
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

    const { error, value } = schema.validate(req.body, { allowUnknown: true });
    if (error) {
      return res.status(400).json({ message: error.details[0].message });
    }

    // Prepare update data from the validated fields
    const updateData = { ...value };

    // If password is provided, hash it and update in the User model
    if (updateData.password) {
      const hashedPassword = await hashPassword(updateData.password);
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
      where: { id },
      data: updateData,
    });
    

    if (!updatedData) {
      return res.status(404).json({ message: "Parent not found" });
    }

    res.status(200).json({
      message: "Teacher updated successfully",
      teacher: updatedData,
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
  const { id } = req.params;

  try {
    // Validate ID
    const teacherId = parseInt(id, 10);
    if (isNaN(teacherId)) {
      return res.status(400).json({ message: "Invalid teacher ID" });
    }

    // Find the teacher by ID
    const teacher = await prisma.teacher.findUnique({
      where: { id: teacherId },
    });

    if (!teacher) {
      return res.status(404).json({ message: "Teacher not found" });
    }

    // Soft delete: Update the `isDeleted` flag to true
    await prisma.teacher.update({
      where: { id: teacherId },
      data: { isDeleted: true },
    });

    await prisma.user.update({
      where: { id: teacher.userId },
      data: { isDeleted: true },
    });

    return res.status(200).json({ message: "Teacher deleted successfully" });
  } catch (error) {
    console.error("Error deleting teacher:", error);

    // Check if the error is a known Prisma error kdjf
    if (error instanceof PrismaClientKnownRequestError) {
      return res.status(500).json({ message: error.meta?.cause || "Database error" });
    }

    return res.status(500).json({ message: "Internal server error" });
  }
};


