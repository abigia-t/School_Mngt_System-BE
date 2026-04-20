const parentRouter = require("./parent.route");
const teacherRouter = require("./teacher.route");
const studentRouter = require("./student.route");
const authRouter = require("./auth.route");

const statRouter = require("./stat.route");
const subjectRouter = require("./subject.route");
const gradeRouter = require("./grade.route");
const paymentRouter = require("./payment.route"); // Import payment router

module.exports = function initRoutes(app) {
  app.use("/smis/auth", authRouter);
  app.use("/smis/parent", parentRouter);
  app.use("/smis/teacher", teacherRouter);
  app.use("/smis/student", studentRouter);

  app.use("/smis/stat", statRouter);
  app.use("/smis/subject", subjectRouter);
  app.use("/smis/grade", gradeRouter);
  // app.use("/smis/payment", paymentRouter); // Add payment route
};
