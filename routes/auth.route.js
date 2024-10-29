const express = require("express");
const router = express.Router();
const AuthController = require("../controller/auth.controller");

router.get("/healthcheck", AuthController.healthcheck);
router.post("/login", AuthController.login);
router.post("/register", AuthController.createUser);

module.exports = router;
