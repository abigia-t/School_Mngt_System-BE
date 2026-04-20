const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...');

  try {
    // Clear existing data (optional - comment out if you want to keep existing data)
    // await prisma.refreshToken.deleteMany({});
    // await prisma.notification.deleteMany({});
    // await prisma.course.deleteMany({});
    // await prisma.subject.deleteMany({});
    // await prisma.student.deleteMany({});
    // await prisma.teacher.deleteMany({});
    // await prisma.parent.deleteMany({});
    // await prisma.admin.deleteMany({});
    // await prisma.grade.deleteMany({});
    // await prisma.user.deleteMany({});

    // Hash passwords
    const adminPassword = await bcrypt.hash('Admin@123', 10);
    const teacherPassword = await bcrypt.hash('Teacher@123', 10);
    const parentPassword = await bcrypt.hash('Parent@123', 10);
    const studentPassword = await bcrypt.hash('Student@123', 10);

    // Create Admin User
    const adminUser = await prisma.user.upsert({
      where: { email: 'admin@school.com' },
      update: {},
      create: {
        email: 'admin@school.com',
        password: adminPassword,
        role: 'ADMIN',
        loginAttemptCount: 0,
      },
    });

    const admin = await prisma.admin.upsert({
      where: { userId: adminUser.id },
      update: {},
      create: {
        name: 'Admin User',
        schoolName: 'Temhert School',
        userId: adminUser.id,
      },
    });

    console.log('✅ Admin created:', admin);

    // Create Teacher User
    const teacherUser = await prisma.user.upsert({
      where: { email: 'teacher@school.com' },
      update: {},
      create: {
        email: 'teacher@school.com',
        password: teacherPassword,
        role: 'TEACHER',
        loginAttemptCount: 0,
      },
    });

    const teacher = await prisma.teacher.upsert({
      where: { userId: teacherUser.id },
      update: {},
      create: {
        firstName: 'John',
        lastName: 'Doe',
        phoneNumber: '+251911234567',
        username: 'johndoe',
        subject: 'Mathematics',
        workingExperience: '5 years',
        userId: teacherUser.id,
      },
    });

    console.log('✅ Teacher created:', teacher);

    // Create Parent User
    const parentUser = await prisma.user.upsert({
      where: { email: 'parent@school.com' },
      update: {},
      create: {
        email: 'parent@school.com',
        password: parentPassword,
        role: 'PARENT',
        loginAttemptCount: 0,
      },
    });

    const parent = await prisma.parent.upsert({
      where: { userId: parentUser.id },
      update: {},
      create: {
        firstName: 'Jane',
        lastName: 'Smith',
        phoneNumber: '+251922345678',
        occupation: 'Engineer',
        address: 'Addis Ababa, Ethiopia',
        relationship: 'Mother',
        userId: parentUser.id,
      },
    });

    console.log('✅ Parent created:', parent);

    // Create Student User
    const studentUser = await prisma.user.upsert({
      where: { email: 'student@school.com' },
      update: {},
      create: {
        email: 'student@school.com',
        password: studentPassword,
        role: 'STUDENT',
        loginAttemptCount: 0,
      },
    });

    // Create a Grade first
    const grade = await prisma.grade.upsert({
      where: { id: 'grade-1' },
      update: {},
      create: {
        id: 'grade-1',
        gradename: 'Grade 10',
        description: 'Secondary Education - Grade 10',
        year: 2026,
        enabled: true,
      },
    });

    const student = await prisma.student.upsert({
      where: { userId: studentUser.id },
      update: {},
      create: {
        firstName: 'Ahmed',
        lastName: 'Hassan',
        grandFatherName: 'Mohammed',
        phoneNumber: '+251933456789',
        address: 'Addis Ababa, Ethiopia',
        contactName: 'Jane Smith',
        age: 16,
        gender: 'Male',
        year: 2026,
        gradeId: grade.id,
        userId: studentUser.id,
        parents: {
          connect: [{ id: parent.id }],
        },
      },
    });

    console.log('✅ Student created:', student);

    // Create a Subject
    const subject = await prisma.subject.upsert({
      where: { id: 1 },
      update: {},
      create: {
        subjectName: 'Mathematics',
        description: 'Mathematics for Grade 10',
        enabled: true,
      },
    });

    console.log('✅ Subject created:', subject);

    // Create a Course
    const course = await prisma.course.upsert({
      where: { id: 1 },
      update: {},
      create: {
        courseName: 'Mathematics 101',
        description: 'Introduction to Mathematics',
        subjectId: subject.id,
        gradeId: grade.id,
        teacherId: teacher.id,
      },
    });

    console.log('✅ Course created:', course);

    console.log('🎉 Database seeding completed successfully!');
    console.log('\n📝 Test Credentials:');
    console.log('   Admin:    admin@school.com / Admin@123');
    console.log('   Teacher:  teacher@school.com / Teacher@123');
    console.log('   Parent:   parent@school.com / Parent@123');
    console.log('   Student:  student@school.com / Student@123');
  } catch (error) {
    console.error('❌ Error seeding database:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();
