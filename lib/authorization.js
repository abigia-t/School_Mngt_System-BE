/**
 * authorize a user
 *
 * @desc handles document access control depending
 * 			 on the role of a user
 *
 * @param {Object} roles User Role Object/Array
 * @param {String} action User Access Status
 */
function authorization(realms, permissions) {
  return function middleware(req, res, next) {
    if (!req._user) {
      res.status(401);
      res.json({
        status: 401,
        type: "AUTHORIZATION_ERROR",
        message: "Missing Authenticated User",
      });
      return;
    }

    var user = req._user;
    var realmFound = false;
    var permissionFound = false;
    var isAuthorized = false;

    realms.forEach(function (realm) {
      if (realm === "*" || user.realm === realm) {
        realmFound = true;
      }
    });

    let permissionGroupNames = [];
    if (user.permissionGroup && user.permissionGroup.length > 0)
      user.permissionGroup.map((_group) => {
        permissionGroupNames.push(..._group.permissions);
      });

    for (let permission of permissions) {
      if (
        user.permissions.includes(permission) ||
        permissionGroupNames.includes(permission)
      ) {
        permissionFound = true;
        break;
      }
    }

    if (realmFound && permissionFound) isAuthorized = true;

    if (!isAuthorized) {
      res.status(401);
      res.json({
        status: 401,
        type: "AUTHORIZATION_ERROR",
        message: "Action Not Allowed",
      });
      return;
    } else {
      next();
    }
  };
}

module.exports = authorization;
