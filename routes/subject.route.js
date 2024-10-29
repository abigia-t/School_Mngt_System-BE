/**
 * Load Module Dependencies.
 */
const express = require("express");

const router = express.Router();

const SubjectController = require("../controller/subject.controller");

const accessControl = require("../lib/authorization");

router.get("/healthcheck", SubjectController.healthcheck);

router.post("/create", SubjectController.create);

router.get("/getSubjects", SubjectController.fetchSubjects);

router.put("/update/:subjectid", SubjectController.updateSubject);

router.delete("/archive/:subjectid", SubjectController.deleteSubject);

// Expose Resource Router
module.exports = router;
