const EventEmitter = require("events").EventEmitter;
const Joi = require("joi");
const jwt = require("jsonwebtoken");

const moment = require("moment-timezone");
moment.tz.setDefault("Africa/Addis_Ababa");

const _CONFIG = require("../config/index");
const { hashPassword } = require("../lib/crypto");

exports.healthcheck = async (req, res, next) => {
  return res.json({
    message: "Auth service active ✅",
  });
};

exports.login = async (req, res, next) => {
  const workflow = new EventEmitter();

  workflow.on("validateData", (authPayload) => {
    const schema = Joi.object().keys({
      email: Joi.string().email().required(),
      password: Joi.string().required(),
    });

    const { error } = schema.validate(authPayload);

    if (error) {
      res.status(400).json({ message: error.details[0].message });
      return;
    }

    workflow.emit("searchUser", authPayload);
  });

  workflow.on("searchUser", async (payload) => {
    const user = await req.prismaRead.User.findUnique({
      where: {
        email: `${payload.email}`,
      },
    });

    if (!user) {
      res.status(400).json({ message: "User not found" });
      return;
    }

    if (
      user.loginAttemptCount >= 10 &&
      moment().diff(user.lastLoginAttempt, "minutes") < 5
    ) {
      const remainingTime = 5 - moment().diff(user.lastLoginAttempt, "minutes");
      res.status(400).json({
        message: `Too many login attempts, please try again after ${remainingTime} minutes`,
      });
      return;
    }

    workflow.emit("createToken", user, payload);
  });

  workflow.on("createToken", async (user, payload) => {
    const hashedPassword = hashPassword(payload.password);
    if (hashedPassword !== user.password) {
      const logincounter = await req.prismaWrite.User.update({
        where: { email: `${payload.email}` },
        data: {
          loginAttemptCount: {
            increment: 1,
          },
          lastLoginAttempt: moment().toISOString(),
        },
      });

      if (5 - logincounter.loginAttemptCount == 0) {
        return res.status(400).json({
          message:
            "Incorrect credential , Account will be locked for 5 minutes on next attempt",
        });
      }
      res.status(400).json({
        message: `Incorrect credential , Remaining attempt : ${
          5 - logincounter.loginAttemptCount
        }`,
      });
      return;
    }

    const tokenPayload = {
      email: user.email,
      role: user.role,
    };
    const token = jwt.sign(tokenPayload, _CONFIG.JWT_Secret, {
      expiresIn: "1d",
    });

    workflow.emit("respond", user, token);
  });

  workflow.on("respond", async (user, token) => {
    const logincounterReset = await req.prismaWrite.User.update({
      where: { email: `${user.email}` },
      data: {
        loginAttemptCount: 0,
        lastLoginAttempt: moment().toISOString(),
      },
    });
    return res.json({
      message: "Login successful",
      token: token,
    });
  });

  const authPayload = req.body;
  workflow.emit("validateData", authPayload);
};

exports.createUser = async (req, res, next) => {
  const workflow = new EventEmitter();

  workflow.on("validateData", (registerPayload) => {
    const schema = Joi.object().keys({
      name: Joi.string().required(),
      email: Joi.string().email().required(),
      password: Joi.string().required(),
    });

    const { error } = schema.validate(registerPayload);

    if (error) {
      res.status(400).json({ message: error.details[0].message });
      return;
    }

    workflow.emit("searchUser", registerPayload);
  });

  workflow.on("searchUser", async (payload) => {
    const user = await req.prismaRead.User.findUnique({
      where: {
        email: `${payload.email}`,
      },
    });

    if (user) {
      res.status(400).json({ message: "User already exists" });
      return;
    }

    workflow.emit("createUser", payload);
  });

  workflow.on("createUser", async (payload) => {
    const hashedPassword = hashPassword(payload.password);
    const newAdmin = await req.prismaWrite.Admin.create({
      data: {
        name: payload.name,
        schoolName: _CONFIG.schoolName,
        user: {
          create: {
            email: payload.email,
            password: hashedPassword,
            role: "ADMIN",
          },
        },
      },
    });

    if (!newAdmin) {
      res
        .status(400)
        .json({ message: "User creation failed, Please try again" });
      return;
    }

    workflow.emit("respond", newAdmin);
  });

  workflow.on("respond", (user) => {
    return res.json({
      message: "User created successfully",
      user: user,
    });
  });

  const registerPayload = req.body;
  workflow.emit("validateData", registerPayload);
};
