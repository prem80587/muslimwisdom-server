const mongoose = require('mongoose')
const Tag = require('../../models/Tag')
const Video = require('../../models/Video')
const Category = require('../../models/Category')
const Favorite = require('../../models/Favorite')
const WatchLater = require('../../models/WatchLater')
const WatchHistory = require('../../models/WatchHistory')
const { validationResult } = require('express-validator')
const WatchCritique = require('../../models/WatchCritique')

exports.SingleVideo = async (req, res, next) => {
    try {
        const video = await Video.findOne({ slug: req.params.vslug }).populate('category', 'name _id').select(['-video']);
        const category = await Category.findOne({ slug: video?.category?._id }).select('_id');
        if (!video) {
            return res.status(404).json({
                success: false,
                error: 'Videos are does not exist!',
            })
        }

        if (category) {
            const videos = await Video.find({ category: category._id }).select(['title', 'subtitle', 'thumbnail', 'slug', 'description']);
            return res.status(200).json({ success: true, data: video, related: videos })
        }

        return res.status(200).json({ success: true, data: video })
    } catch (error) {
        next(error);
    }
}

exports.AddFavorite = async (req, res, next) => {
    try {
        const isExist = await Favorite.findOne({ video: req.body.video, user: req.user._id })
        if (isExist) {
            return res.status(404).json({
                success: false,
                error: 'Video is already exists!',
            })
        }

        req.body.user = req.user._id;
        await Favorite.create(req.body)
        return res.status(200).json({
            success: true,
            msg: 'Action performed!',
        })
    } catch (err) {
        next(err)
    }
}

exports.DeleteFavorite = async (req, res, next) => {
    try {
        const isDeleted = await Favorite.findOneAndDelete({
            video: req.params.id,
            user: req.user._id
        })

        if (!isDeleted) {
            return res.status(404).json({
                success: false,
                error: 'Video does not exists!',
            })
        }

        return res.status(200).json({
            success: true,
            msg: 'Video removed!',
        })
    } catch (err) {
        next(err)
    }
}

exports.UserFavoriteItems = async (req, res, next) => {
    try {
        const videos = await Favorite.aggregate([
            {
                $match: { user: new mongoose.Types.ObjectId(req.user._id) }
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
                    duration: 1,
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
                        },
                    }
                }
            }
        ])
        return res.status(200).json({ success: true, data: videos })
    } catch (error) {
        next(error)
    }
}

exports.AddWatchLater = async (req, res, next) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(422).json({ success: false, error: errors.array()[0].msg });
        }

        const isExist = await WatchLater.findOne({
            video: req.body.video,
            user: req.user._id
        })

        if (isExist) {
            return res.status(404).json({
                success: false,
                error: 'Video is already exists!',
            })
        }

        req.body.user = req.user._id
        await WatchLater.create(req.body)
        return res.status(200).json({
            success: true,
            msg: 'Video add watch later playlist!',
        })
    } catch (err) {
        next(err)
    }
}

exports.DeleteWatchLater = async (req, res, next) => {
    try {
        const isDeleted = await WatchLater.findOneAndDelete({
            video: req.params.id,
            user: req.user._id
        })
        if (!isDeleted) {
            return res.status(404).json({
                success: false,
                error: 'Video does not exists!',
            })
        }
        return res.status(200).json({
            success: true,
            msg: 'Video removed!',
        })
    } catch (err) {
        next(err)
    }
}

exports.UserWatchLaterItems = async (req, res, next) => {
    try {
        const videos = await WatchLater.aggregate([
            {
                $match: { user: new mongoose.Types.ObjectId(req.user._id) }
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
        return res.status(200).json({ success: true, data: videos })
    } catch (error) {
        next(error)
    }
}

exports.AddWatchHistory = async (req, res, next) => {
    try {
        if (Object.keys(req.body).length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Video & User does not exist!',
            })
        }
        const isExist = await WatchHistory.findOne({ video: req.body.video, user: req.user._id })
        if (isExist) {
            return res.status(404).json({
                success: false,
                error: 'Video is already exists!',
            })
        }
        req.body.user = req.user._id;
        const created = await WatchHistory.create(req.body)

        if (created) {
            return res.status(200).json({
                success: true,
                msg: 'Action performed!',
            })
        }
    } catch (err) {
        next(err)
    }
}

exports.UserWatchHistoryItems = async (req, res, next) => {
    try {
        const videos = await WatchHistory.aggregate([
            {
                $match: { user: new mongoose.Types.ObjectId(req.user._id) }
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
        return res.status(200).json({ success: true, data: videos })
    } catch (error) {
        next(error)
    }
}

exports.WatchCritiqueItems = async(req, res, next)=>{
    try{
        const watchcritiquesitems = await WatchCritique.aggregate([
            {$match:{video: new mongoose.Types.ObjectId(req.params.id) }},
            {
                $lookup: {
                    from: 'videos',
                    localField: 'watchcritique',
                    foreignField: '_id',
                    as: 'videoinfo',
                    pipeline: [
                        {
                            $lookup: {
                                from: 'authors',
                                localField: 'author',
                                foreignField: '_id',
                                as: 'authorinfo'
                            }
                        },
                        {
                            $addFields: {
                                authorinfo: {
                                    $first: '$authorinfo'
                                },
                            }
                        },
                    ]
                }
            },
            {
                $addFields: {
                    videoinfo: { $first: '$videoinfo' },
                }
            },
            {
                $project: {
                    _id: 1,
                    videoinfo: {
                        _id: "$videoinfo._id",
                        slug: "$videoinfo.slug",
                        type: "$videoinfo.type",
                        title: "$videoinfo.title",
                        duration: "$videoinfo.duration",
                        thumbnail: "$videoinfo.thumbnail",
                        authorinfo: {
                            _id:'$videoinfo.authorinfo._id',
                            name:'$videoinfo.authorinfo.name',
                            slug:'$videoinfo.authorinfo.slug',
                            image:'$videoinfo.authorinfo.image',
                        }
                    }
                }
            }
        ])

        res.status(200).json({
            success:true,
            data:watchcritiquesitems
        })
    }catch(err){
        return next(err)
    }
} 

exports.VideoQuaranResearch = async(req, res, next)=>{
    try{
        const video = await Video.findOne({_id:req.params.id}).select(['banner','title'])
        const tags = await Tag.find({video:req.params.id}).select(['keyword','type', 'description'])

        res.status(200).json({
            success:true,
            data:{video,tags}
        })
    }catch(err){
        return next(err)
    }
} 
