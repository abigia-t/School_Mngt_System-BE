// Load Module Dependencies
const unless = require("express-unless");
const jwt = require("jsonwebtoken");

module.exports = function authenticate(opts) {
  const Authmiddleware = async function middleware(req, res, next) {
    const authorization = req.get("Authorization");

    if (!authorization) {
      res.status(403);
      res.json({
        status: 403,
        type: "AUTHENTICATION_ERROR",
        message: "Use the Right Authentication",
      });
      return;
    }

    var authParts = authorization.split(" ");

    if (authParts[0] !== "Bearer" || !authParts[1]) {
      res.status(403);
      res.json({
        status: 403,
        type: "AUTHENTICATION_ERROR",
        message: "Wrong Authentication Schema",
      });

      return;
    }

    try {
      const token = authParts[1];
      const _tokenInfo = jwt.verify(token, process.env.JWT_SECRET_KEY);

      const user = await req.prismaRead.User.findUnique({
        where: {
          email: _tokenInfo.email,
        },
      });

      req._user = user;
      //   req._user = {
      //     _id: _tokenInfo._id,
      //     phoneNumber: _tokenInfo.phoneNumber,
      //     email: _tokenInfo.email,
      //     userCode: _tokenInfo.userCode,
      //     fullName: _tokenInfo.fullName,
      //     organizationName: _tokenInfo.organizationName,
      //     organizationID: _tokenInfo.organizationID,
      //     realm: _tokenInfo.realm,
      //     permissions: _tokenInfo.permissions,
      //   };

      next();
    } catch (error) {
      console.log(error);
      res.status(403).json({
        message: "Token is not valid!",
      });
    }
  };

  Authmiddleware.unless = unless;

  return Authmiddleware;
};
