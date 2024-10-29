const jwt = require("jsonwebtoken");
const _CONFIG = require("../config/index"); // Assuming JWT secret is stored here

// Middleware for role-based access control
const accessControl = (...allowedRoles) => {
  return (req, res, next) => {
    const token = req.get("Authorization");

    if (!token) {
      return res
        .status(403)
        .json({ message: "No token provided, access denied" });
    }

    try {
      // Verify the token and extract the payload
      const decoded = jwt.verify(token.split(" ")[1], _CONFIG.JWT_Secret);

      // Check if the user's role is allowed to access the resource
      if (allowedRoles.length && !allowedRoles.includes(decoded.role)) {
        return res.status(403).json({
          message: "You do not have permission to access this resource",
        });
      }

      // Attach the user information to the request object
      req._user = decoded;
      next();
    } catch (error) {
      return res.status(401).json({ message: "Invalid or expired token" });
    }
  };
};

module.exports = accessControl;
