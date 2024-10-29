require("dotenv").config();
module.exports = {
    schoolName: process.env.SCHOOL_NAME,   
    JWT_Secret: process.env.JWT_SECRET_KEY,
    JWT_SALT : process.env.JWT_SALT,
}