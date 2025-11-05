const slugify = require('slugify')
const mongoose = require('mongoose')
const Playlist = require("../models/Playlist")
const PlaylistItem = require("../models/PlaylistItem")
const { validationResult } = require('express-validator')

exports.CreatePlayList = async (req, res, next) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(422).json({ success: false, error: errors.array()[0].msg });
        }

        req.body.user = req.user._id;
        req.body.keyword = req.body.title;
        req.body.slug = slugify(req.body.title.trim(), '-');
        const playlist = await Playlist.create(req.body);
        if (!playlist) {
            return res.status(404).json({
                success: false,
                error: 'Something went wrong!'
            })
        }

        return res.status(200).json({
            success: true,
            msg: 'Playlist saved!'
        })
    } catch (err) {
        return next(err)
    }
}

exports.PlayListList = async (req, res, next) => {
    try {
        const playlist = await Playlist.find({ user: req.user._id });
        if (!playlist?.length) {
            return res.status(404).json({
                success: false,
                error: 'Playlist does not exists!'
            })
        }

        return res.status(200).json({
            success: true,
            data: playlist
        })
    } catch (err) {
        return next(err)
    }
}

exports.AddItemsInPlayList = async (req, res, next) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(422).json({ success: false, error: errors.array()[0].msg });
        }

        const isExists = await PlaylistItem.findOne({
            user: req.user._id,
            video: req.body.video,
            playlist: req.body.playlist,
        });

        if (isExists) {
            return res.status(404).json({
                success: false,
                error: 'Video already exists!'
            })
        }

        req.body.user = req.user._id;
        const playlist = await PlaylistItem.create(req.body);
        if (!playlist) {
            return res.status(404).json({
                success: false,
                error: 'Something went wrong!'
            })
        }

        return res.status(200).json({
            success: true,
            msg: 'Video added in playlist!'
        })
    } catch (err) {
        return next(err)
    }
}

exports.DeleteItemsInPlayList = async (req, res, next) => {
    try {
        const isExists = await PlaylistItem.findOne({
            user: req.user._id,
            video: req.params.video,
            playlist: req.params.playlist,
        });

        if (!isExists) {
            return res.status(404).json({
                success: false,
                error: 'Video does not exists!'
            })
        }

        const isDelete = await PlaylistItem.findByIdAndDelete(isExists._id);
        if (!isDelete) {
            return res.status(404).json({
                success: false,
                error: 'Something went wrong!'
            })
        }

        return res.status(200).json({
            success: true,
            msg: 'Video removed!'
        })
    } catch (err) {
        return next(err)
    }
}

exports.UserPlayListContent = async (req, res, next) => {
    try {
        const playlist = await Playlist.findOne({ slug: req.params.slug, user: req.user._id });
        if (!playlist) {
            return res.status(404).json({
                success: false,
                error: 'Playlist does not exist!'
            })
        }

        const videos = await PlaylistItem.aggregate([
            {
                $match: {
                    user: new mongoose.Types.ObjectId(req.user._id),
                    playlist: new mongoose.Types.ObjectId(playlist._id)
                }
            },
            { $sort: { createdAt: -1 } },
            {
                $lookup: {
                    from: 'videos',
                    localField: 'video',
                    foreignField: '_id',
                    as: 'videoinfo',
                    pipeline: [
                        {
                            $lookup: {
                                from: 'series',
                                localField: 'series',
                                foreignField: '_id',
                                as: 'seriesinfo'
                            }
                        },
                        {
                            $lookup: {
                                from: 'seasons',
                                localField: 'season',
                                foreignField: '_id',
                                as: 'seasoninfo'
                            }
                        },
                        {
                            $addFields: {
                                seriesinfo: {
                                    $first: '$seriesinfo'
                                },
                                seasoninfo: {
                                    $first: '$seasoninfo'
                                },
                            }
                        }
                    ]
                }
            },
            {
                $lookup: {
                    from: 'watchitems',
                    let: {
                        video: "$video",
                        user: req.user._id
                    },
                    pipeline: [
                        {
                            $match: {
                                $expr: {
                                    $and: [
                                        { $eq: ["$video", "$$video"] },
                                        { $eq: ["$user", "$$user"] }
                                    ]
                                }
                            }
                        }
                    ],
                    as: 'watchitems',
                },
            },
            {
                $addFields: {
                    watchitems: {
                        $first: '$watchitems'
                    }
                }
            },
            {
                $addFields: {
                    videoinfo: {
                        $first: '$videoinfo'
                    },
                }
            },
            {
                $project: {
                    _id: 1,
                    playlist: 1,
                    videoinfo: {
                        $cond: {
                            if: { $eq: ['$videoinfo', null] },
                            then: {},
                            else: {
                                _id: "$videoinfo._id",
                                type: "$videoinfo.type",
                                slug: "$videoinfo.slug",
                                title: "$videoinfo.title",
                                episode: "$videoinfo.episode",
                                duration: "$videoinfo.duration",
                                thumbnail: "$videoinfo.thumbnail",
                                seriesname: "$videoinfo.seriesinfo.title",
                                seasoninfo: "$videoinfo.seasoninfo.title",
                                currentduration: "$watchitems.currentduration",
                            }
                        }
                    }
                }
            }
        ])

        return res.status(200).json({
            success: true,
            data: videos
        })
    } catch (err) {
        return next(err)
    }
}