const express = require("express");
const router = express.Router();
const gradeController = require("../controller/grade.controller");

// Grade Routes
router.post("/grades", gradeController.createGrade);
router.get("/grades", gradeController.getAllGrades);
router.put("/grades/:id", gradeController.updateGrade);
router.delete("/grades/:id", gradeController.deleteGrade);

module.exports = router;
