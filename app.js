/**
 * Load Module Dependencies
 *
 */
const express = require("express");
const router = require("./routes");

require("dotenv").config();

const authenticate = require("./lib/authenticate");
const app = express();

const cors = require("cors");
const { prismaRead, prismaWrite } = require("./config/db");
app.use(cors());
app.use(function (req, res, next) {
  res.header("Access-Control-Allow-Origin", "*");
  res.header(
    "Access-Control-Allow-Headers",
    "Accept, Content-Type, access-control-allow-origin, x-api-applicationid, authorization"
  );
  res.header(
    "Access-Control-Allow-Methods",
    "OPTIONS, GET, PUT, PATCH, POST, DELETE"
  );
  next();
});

// Parser JSON body Requests
app.use(express.json());

// async function validateDBConnection() {
//   try {
//     // Execute a simple query to check the connectivity
//     const result = await prismaRead.$queryRaw`SELECT 1`;

//     // If the query executes successfully, the database connection is valid
//     console.log('Database connection is valid');
//   } catch (error) {
//     // If an error occurs, the database connection is not valid
//     console.error('Database connection validation failed:', error);
//   }
// }

// Middleware to establish the database connection
app.use((req, res, next) => {
  req.prismaRead = prismaRead;
  req.prismaWrite = prismaWrite;
  next();
});

//Authentication
app.use(
  authenticate().unless({
    path: [
      "smis/parent/healthcheck",
      "smis/auth/healthcheck",
      "smis/stat/healthcheck",
      "smis/subject/healthcheck",
      "smis/grade/healthcheck",
      "smis/auth/login",
      "smis/auth/register",
    ],
  })
);


router(app);

// MOVE TO MORE APPROPRIATE FILE

app.use(function notFound(err, req, res, next) {
  res.json({ message: err.message });
});

// Listen on Port
const server = app.listen(14217, function connectionListener() {
  console.log("app running at port 14217");
  // setTimeout(() => {
  //   validateDBConnection();
  // }, 3000);
});

// Export app interface
module.exports = app;
