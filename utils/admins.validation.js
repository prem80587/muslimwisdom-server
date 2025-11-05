const User = require('../models/User')
const { body } = require("express-validator")

exports.VideoValidation = [
    body("title").not().isEmpty().withMessage("Video title required!").isString().withMessage("Video title should be string!"),
    body("category").not().isEmpty().withMessage("Category is required!"),
    body("topic").not().isEmpty().withMessage("Please select any topic!"),
    body("author").not().isEmpty().withMessage("Please select author!"),
];

exports.SeriesValidation = [
    body("title").not().isEmpty().withMessage("Series title required!"),
    body("category").not().isEmpty().withMessage("Category is required!"),
    body("topic").not().isEmpty().withMessage("Please select any topic!"),
    body("author").not().isEmpty().withMessage("Please select author !"),
];

exports.LoginValidation = [
    body("email").not().isEmpty().withMessage("Email is required!").isEmail().withMessage("Please enter an valid email!"),
    body("password").trim().isLength({ min: 5 }).withMessage("Password should be at least 5 characters!"),
];

exports.AdminValidation = [
    body("firstname").not().isEmpty().withMessage("Firstname required!"),
    body("lastname").not().isEmpty().withMessage("Lastname is required!"),
    body("email").not().isEmpty().withMessage("Email is required!").isEmail().withMessage("Please enter an valid email!").custom((value, { req }) => {
        return User.findOne({ email: value }).then((userDoc) => {
            if (userDoc) {
                return Promise.reject('E-mail address already exists!')
            }
        })
    }),
    body("password").trim().isLength({ min: 5 }).withMessage("Password should be at least 5 characters!"),
];

exports.AdminUpdateValidation = [
    body("firstname").not().isEmpty().withMessage("Firstname required!"),
    body("lastname").not().isEmpty().withMessage("Lastname is required!"),
    body("email").not().isEmpty().withMessage("Email is required!"),
];

exports.ArticleValidation = [
    body("title").not().isEmpty().withMessage("Blog title required!"),
    body("description").not().isEmpty().withMessage("Description is required!"),
    body("category").not().isEmpty().withMessage("Category is required!"),
    body("author").not().isEmpty().withMessage("Please select author!"),
];

exports.SeasonValidation = [
    body("series").not().isEmpty().withMessage("Series is required!"),
];

exports.AuthorValidation = [
    body("name").not().isEmpty().withMessage("Author name is required!"),
];

exports.CategoryValidation = [
    body("name").not().isEmpty().withMessage("Category name required!").isString().withMessage("Category name should be string!"),
    body("type").not().isEmpty().withMessage("Select the type of category!"),
];

exports.EpisodeValidation = [
    body("title").not().isEmpty().withMessage("Episode title required!"),
    body("series").not().isEmpty().withMessage("Please select series!"),
    body("season").not().isEmpty().withMessage("Season is required!"),
];

exports.PromptValidation = [
    body("title").not().isEmpty().withMessage("Title is required!"),
    body("description").not().isEmpty().withMessage("Description is required!"),
];