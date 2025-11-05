const WatchAgain = require("../models/WatchAgain")
const { validationResult } = require('express-validator')

exports.AddWatchAgain = async (req, res, next) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(422).json({ success: false, error: errors.array()[0].msg });
        }

        const isExists = await WatchAgain.findOne({
            user: req.user._id,
            video: req.body.video,
        });

        if (isExists) {
            return res.status(404).json({
                success: false,
                error: 'Video already exists!'
            })
        }

        req.body.user = req.user._id;
        const watched = await WatchAgain.create(req.body);
        if (!watched) {
            return res.status(404).json({
                success: false,
                error: 'Something went wrong!'
            })
        }

        return res.status(200).json({
            success: true,
            msg: 'Saved!'
        })
    } catch (err) {
        return next(err)
    }
}

exports.UserWatchAgainList = async (req, res, next) => {
    try {
        const watched = await WatchAgain.find({ user: req.user._id });
        if (!watched?.length) {
            return res.status(200).json({
                success: true,
                data: []
            })
        }

        return res.status(200).json({
            success: true,
            data: watched
        })
    } catch (err) {
        return next(err)
    }
}