/**
 * Load Module Dependencies.
 */
const express = require("express");

const router = express.Router();

const StatController = require("../controller/stat.controller");

const accessControl = require("../lib/authorization");

router.get("/healthcheck", StatController.healthcheck);

router.get("/fetchstat", StatController.getStats);

// Expose Resource Router
module.exports = router;
