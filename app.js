const express = require("express");
const router = require("./routes");
const cookieParser = require("cookie-parser");
const cors = require("cors");
const requestIdMiddleware = require("./middleware/requestId");
const { errorHandler } = require("./lib/errorHandler");
const { apiLimiter } = require("./middleware/rateLimiter");
const { generateCSRFToken, verifyCSRFToken } = require("./middleware/csrf");
const { corsOptions, validateCORSConfig } = require("./lib/corsConfig");
const { validateEnvironment, printConfigSummary } = require("./lib/envConfig");
const securityHeaders = require("./middleware/securityHeaders");
const secretsManager = require("./lib/secretsManager");
const {
  gracefulShutdownMiddleware,
  setupGracefulShutdown,
} = require("./middleware/gracefulShutdown");

require("dotenv").config();

// Validate environment configuration at startup
validateEnvironment();
printConfigSummary();

// Initialize secrets manager
secretsManager.initialize();
secretsManager.printSecretsSummary();

// Validate CORS configuration
validateCORSConfig();

const authenticate = require("./lib/authenticate");
const app = express();

const { prismaRead, prismaWrite } = require("./config/db");

// =============================
// ✅ MIDDLEWARE ORDER (IMPORTANT)
// =============================

// 1. Security headers
app.use(securityHeaders);

// 2. Graceful shutdown
app.use(gracefulShutdownMiddleware);

// 3. ✅ CORS (ONLY ONCE)
app.use(cors(corsOptions));
app.options("*", cors(corsOptions));

// 4. Body & cookies
app.use(express.json());
app.use(cookieParser());

// 5. Utilities
app.use(requestIdMiddleware);
app.use(apiLimiter);

// 6. Debug logger (optional but helpful)
app.use((req, res, next) => {
  console.log(`➡️ ${req.method} ${req.path}`);
  console.log(`Origin: ${req.get("origin")}`);
  next();
});

// 7. Database connection
app.use((req, res, next) => {
  req.prismaRead = prismaRead;
  req.prismaWrite = prismaWrite;
  next();
});

// =============================
// ✅ AUTHENTICATION
// =============================
app.use(
  authenticate().unless({
    method: "OPTIONS",
    path: [
      "/smis/parent/healthcheck",
      "/smis/auth/healthcheck",
      "/smis/stat/healthcheck",
      "/smis/subject/healthcheck",
      "/smis/grade/healthcheck",
      "/smis/auth/login",
      "/smis/auth/register",
      "/smis/auth/refresh",
    ],
  })
);

// =============================
// ✅ CSRF (SAFE IMPLEMENTATION)
// =============================
app.use((req, res, next) => {
  const publicRoutes = [
    "/smis/auth/login",
    "/smis/auth/register",
    "/smis/auth/refresh",
  ];

  // Skip CSRF for public routes
  if (publicRoutes.includes(req.path)) {
    return next();
  }

  generateCSRFToken(req, res, () => {
    verifyCSRFToken(req, res, next);
  });
});

// =============================
// ✅ ROUTES
// =============================
router(app);

// =============================
// ❌ NOT FOUND HANDLER
// =============================
app.use(function notFound(req, res) {
  res.status(404).json({
    success: false,
    error: {
      code: "NOT_FOUND",
      message: "Endpoint not found",
      requestId: req.requestId,
    },
  });
});

// =============================
// ❌ GLOBAL ERROR HANDLER
// =============================
app.use(errorHandler);

// =============================
// 🚀 START SERVER
// =============================
const server = app.listen(14217, function () {
  console.log("🚀 Server running at http://localhost:14217");
});

// Graceful shutdown
setupGracefulShutdown(server, prismaRead, prismaWrite);

module.exports = app;