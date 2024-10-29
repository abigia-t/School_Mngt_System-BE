const EventEmitter = require("events").EventEmitter;
const Joi = require("joi");
exports.healthcheck = async (req, res, next) => {
  return res.json({
    message: "Subject service active ✅",
  });
};

exports.create = (req, res, next) => {
  const workflow = new EventEmitter();

  workflow.on("validateData", async (subjectPayload) => {
    const schema = Joi.object({
      subjectName: Joi.string().required(),
      description: Joi.string().required(),
    });

    const { error } = schema.validate(subjectPayload);

    if (error) {
      res.status(400).json({ message: error.details[0].message });
      return;
    }

    workflow.emit("searchSubject", subjectPayload);
  });

  workflow.on("searchSubject", async (subjectPayload) => {
    const subject = await req.prismaRead.subject.findFirst({
      where: {
        subjectName: {
          equals: subjectPayload.subjectName?.toLowerCase(),
        },
      },
    });

    if (subject) {
      res.status(400).json({ message: "Subject already exist" });
      return;
    }

    workflow.emit("createSubject", subjectPayload);
  });

  workflow.on("createSubject", async (subjectPayload) => {
    const subject = await req.prismaWrite.Subject.create({
      data: subjectPayload,
    });

    if (!subject) {
      res.status(400).json({ message: "Subject not created" });
      return;
    }
    
    workflow.emit("respond", subject);
  });

  workflow.on("respond", (subject) => {
    return res.json(subject);
  });

  const subjectPayload = req.body;
  workflow.emit("validateData", subjectPayload);
};

exports.fetchSubjects = async (req, res, next) => {
  const workflow = new EventEmitter();

  workflow.on("fetchSubjects", async () => {
    const subjects = await req.prismaRead.subject.findMany({
      where: {
        isDeleted: false,
      }
    });

    res.json(subjects);
  });

  workflow.emit("fetchSubjects");
};

exports.updateSubject = (req, res, next) => {
  const workflow = new EventEmitter();
  const subjectid = Number(req.params.subjectid);

  workflow.on("validateData", async (subjectPayload) => {
    const schema = Joi.object({
      subjectName: Joi.string().optional(),
      description: Joi.string().optional(),
    });

    const { error } = schema.validate(subjectPayload);

    if (error) {
      res.status(400).json({ message: error.details[0].message });
      return;
    }

    workflow.emit("searchSubject", subjectPayload);
  });

  workflow.on("searchSubject", async (subjectPayload) => {
    const subject = await req.prismaRead.subject.findFirst({
      where: {
        id: subjectid,
      },
    });

    if (!subject) {
      res.status(400).json({ message: "Subject does not exist" });
      return;
    }

    workflow.emit("updateSubject", subjectPayload);
  });

  workflow.on("updateSubject", async (subjectPayload) => {

    const updatedSubject = await req.prismaWrite.subject.update({
      where: {
        id: subjectid,
      },
      data: subjectPayload,
    });

    if (!updatedSubject) {
      res.status(400).json({ message: "Subject not updated" });
      return;
    }
    
    workflow.emit("respond", updatedSubject);
  });

  workflow.on("respond", (subject) => {
    return res.json(subject);
  });

  const subjectPayload = req.body;
  workflow.emit("validateData", subjectPayload);
};

exports.deleteSubject = (req, res, next) => {
  const workflow = new EventEmitter();

  workflow.on("searchSubject", async (subjectid) => {
    const subject = await req.prismaRead.subject.findFirst({
      where: {
        id: subjectid,
        enabled: true,
        isDeleted: false,
      },
    });

    if (!subject) {
      res.status(400).json({ message: "Subject doesnot exist" });
      return;
    }

    workflow.emit("deleteSubject", subjectid);
  });

  workflow.on("deleteSubject", async (subjectid) => {

    const updatedSubject = await req.prismaWrite.subject.update({
        where: {
          id: subjectid,
        },
        data: {
            enabled: false,
            isDeleted: true
        },
    });

    if (!updatedSubject) {
      res.status(400).json({ message: "Subject not deleted" });
      return;
    }
    
    workflow.emit("respond", updatedSubject);
  });

  workflow.on("respond", (subject) => {
    res.status(201).json({
      message: "Subject deleted successfully"
  });
  });

  const subjectid = Number(req.params.subjectid);
  workflow.emit("searchSubject", subjectid);
};
