const User = require('../models/User')
const { body } = require("express-validator")

exports.LoginValidation = [
    body("email").not().isEmpty().withMessage("Email is required!").isEmail().withMessage("Please enter an valid email!"),
    body("password").trim().isLength({ min: 5 }).withMessage("Password should be at least 5 characters!"),
];

exports.UserValidation = [
    body("firstname").not().isEmpty().withMessage("Firstname required!").isString().withMessage("Firstname should be string!"),
    body("lastname").not().isEmpty().withMessage("Lastname is required!"),
    body("email").not().isEmpty().withMessage("Email is required!").isEmail().withMessage("Please enter an valid email!").custom((value, { req }) => {
        return User.findOne({ email: value }).then((userDoc) => {
            if (userDoc) {
                return Promise.reject('E-mail address already exists!')
            }
        })
    }),
    body("password").trim().isLength({ min: 5 }).withMessage("Password should be at least 5 characters!"),
    body("where").trim().isLength({ min: 5 }).withMessage("Please select where did you heared about us?"),
];

exports.WatchLaterValid = [
    body("video").not().isEmpty().withMessage("Please select any episode or video!"),
    body("duration").not().isEmpty().withMessage("Video duration is not valid!"),
];

exports.PlaylistValidation = [
    body("title").not().isEmpty().withMessage("Title is required!"),
];

exports.PlaylistItemValid = [
    body("playlist").not().isEmpty().withMessage("Please select any playlist!"),
    body("video").not().isEmpty().withMessage("Please select any episode or video!"),
    body("duration").not().isEmpty().withMessage("Video duration is not valid!"),
];

exports.FavoriteValidation = [
    body("video").not().isEmpty().withMessage("Please select any episode or video!"),
    body("duration").not().isEmpty().withMessage("Video duration is not valid!"),
];

exports.WatchAgainValid = [
    body("video").not().isEmpty().withMessage("Please select any episode or video!")
];

exports.WatchItemValid = [
    body("video").not().isEmpty().withMessage("Please select any episode or video!"),
    body("currentduration").not().isEmpty().withMessage("Current duration required!")
];

exports.UpdateUserValid = [
    body("firstname").not().isEmpty().withMessage("Firstname required!"),
    body("lastname").not().isEmpty().withMessage("Lastname is required!"),
    body("email").not().isEmpty().withMessage("Email is required!").isEmail().withMessage("Please enter an valid email!")
];

exports.UpdateUserPassValid = [
    body("password").not().isEmpty().withMessage("Old password is required!"),
    body("newpassword").not().isEmpty().withMessage("New password is required!"),
    body("confirmpass").not().isEmpty().withMessage("Confirm password is required!"),
];

exports.ContactValidation = [
    body("name").not().isEmpty().withMessage("Name is required!"),
    body("email").not().isEmpty().withMessage("Email is required!"),
    body("subject").not().isEmpty().withMessage("Subject is required!"),
    body("message").not().isEmpty().withMessage("Message is required!"),
];
exports.ReportValidation = [
    body("name").not().isEmpty().withMessage("Name is required!"),
    body("email").not().isEmpty().withMessage("Email is required!"),
    body("message").not().isEmpty().withMessage("Problem you found is required!"),
];

