const express = require("express");
const router = express.Router();
const AuthController = require("../controller/auth.controller");
const { loginLimiter } = require("../middleware/rateLimiter");

router.get("/healthcheck", AuthController.healthcheck);
router.post("/login", loginLimiter, AuthController.login);
router.post("/register", AuthController.createUser);
router.post("/refresh", AuthController.refreshToken);
router.post("/logout", AuthController.logout);

module.exports = router;
