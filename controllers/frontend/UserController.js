const fs = require('fs')
const path = require('path')
const bcrypt = require('bcryptjs')
const mongoose = require('mongoose')
const User = require('../../models/User')
const Video = require('../../models/Video')
const storage = require('../../utils/google')
const Series = require('../../models/Series')
const Content = require('../../models/Content')
const Article = require('../../models/Article')
const Category = require('../../models/Category')
const WatchItem = require('../../models/WatchItem')
const { validationResult } = require('express-validator')

exports.HomePageLatestSingleItem = async (req, res, next) => {
    try {
        const video = await Video.aggregate([
            { $sort: { createdAt: -1 } },
            { $limit: 1 },
            {
                $lookup: {
                    from: 'series',
                    localField: 'series',
                    foreignField: '_id',
                    as: 'seriesinfo',
                },
            },
            {
                $lookup: {
                    from: 'authors',
                    localField: 'author',
                    foreignField: '_id',
                    as: 'authorinfo',
                },
            },

            {
                $addFields: {
                    seriesinfo: {
                        $first: '$seriesinfo'
                    },
                    favorites: {
                        $first: '$favorites'
                    },
                    watchlaters: {
                        $first: '$watchlaters'
                    },
                    authorinfo: {
                        $first: '$authorinfo'
                    },
                }
            },
            {
                $project: {
                    _id: 1,
                    doc: 1,
                    type: 1,
                    title: 1,
                    video: 1,
                    banner: 1,
                    duration: 1,
                    preview: 1,
                    series: 1,
                    authorinfo: "$authorinfo",
                    seriesid: "$seriesinfo._id",
                    seriestitle: "$seriesinfo.title",
                },
            }
        ]);

        const series = await Series.aggregate([
            { $sort: { createdAt: -1 } },
            { $limit: 12 },
            {
                $lookup: {
                    from: 'seasons',
                    localField: '_id',
                    foreignField: 'series',
                    as: 'seasons',
                    pipeline: [
                        {
                            $lookup: {
                                from: 'videos',
                                localField: '_id',
                                foreignField: 'season',
                                as: 'episode'
                            }
                        },
                    ]
                },
            },
            {
                $lookup: {
                    from: 'videos',
                    localField: '_id',
                    foreignField: 'series',
                    as: 'videos'
                }
            },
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
                    season: {
                        $first: "$seasons"
                    },
                    authorinfo: {
                        $first: "$authorinfo"
                    },
                    episode: {
                        $first: {
                            $first: "$seasons.episode"
                        }
                    },
                }
            },
            {
                $project: {
                    _id: 1,
                    type: 1,
                    slug: 1,
                    title: 1,
                    banner: 1,
                    thumbnail: 1,
                    season: {
                        title: "$season.title",
                        name: "$season.name",
                    },
                    authorinfo: '$authorinfo',
                    totalEpisode: { $size: '$videos' },
                    episodes: {
                        _id: '$episode._id',
                        type: '$episode.type',
                        title: '$episode.title',
                        episode: '$episode.episode',
                    },
                },
            },
        ]);

        const watchagain = await WatchItem.aggregate([
            { $match: { user: new mongoose.Types.ObjectId(req.user._id), isCompleted: true } },
            { $sort: { createdAt: -1 } },
            { $limit: 12 },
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
        ]);

        const isSeries = await Series.find().populate('author').sort({ createdAt: -1 }).limit(1).select(['_id', 'title']);

        const episods = await Video.aggregate([
            { $match: { series: new mongoose.Types.ObjectId(isSeries[0]?._id) } },
            { $limit: 12 },
            {
                $lookup: {
                    from: 'series',
                    localField: 'series',
                    foreignField: '_id',
                    as: 'seriesinfo',
                },
            },
            {
                $lookup: {
                    from: 'seasons',
                    localField: 'season',
                    foreignField: '_id',
                    as: 'seasoninfo',
                },
            },
            {
                $addFields: {
                    seriesinfo: {
                        $first: '$seriesinfo'
                    },
                    seasoninfo: {
                        $first: '$seasoninfo'
                    }
                }
            },
            {
                $project: {
                    _id: 1,
                    doc: 1,
                    type: 1,
                    episode: 1,
                    slug: 1,
                    title: 1,
                    thumbnail: 1,
                    duration: 1,
                    series: 1,
                    seriestitle: "$seriesinfo.title",
                    seasontitle: "$seasoninfo.title"
                },
            }
        ]);

        const topics = await Category.find({ type: 'topics', category: { $ne: null } }).sort({ createdAt: -1 }).select(['name', 'image', 'slug', 'type']).limit(12);
        const more_topics = await Category.find({ type: 'topics', category: { $ne: null } }).select(['name', 'image', 'slug', 'type']).limit(12);
        const first_topic = await Category.find({ type: 'topics', category: { $ne: null } }).select(['name', 'image', 'slug', 'type']).limit(1);

        const topic_videos = await Content.aggregate([
            { $match: { category: new mongoose.Types.ObjectId(first_topic[0]._id) } },
            { $sort: { _id: -1 } },
            { $limit: 12 },
            {
                $lookup: {
                    from: 'series',
                    localField: 'series',
                    foreignField: '_id',
                    as: 'seriesinfo',
                    pipeline: [
                        {
                            $lookup: {
                                from: 'seasons',
                                localField: '_id',
                                foreignField: 'series',
                                as: 'seasons'
                            }
                        },
                        {
                            $lookup: {
                                from: 'videos',
                                localField: '_id',
                                foreignField: 'series',
                                as: 'episodes'
                            }
                        },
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
                                totalSeason: {
                                    $size: '$seasons'
                                },
                                totalEpisodes: {
                                    $size: '$episodes'
                                },
                                authorinfo: {
                                    $first: '$authorinfo'
                                },
                            }
                        },
                    ]
                }
            },
            {
                $lookup: {
                    from: 'videos',
                    localField: 'video',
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
                    videoinfo: {
                        $first: '$videoinfo'
                    },
                    seriesinfo: {
                        $first: '$seriesinfo'
                    },
                }
            },
            {
                $project: {
                    _id: 1,
                    seriesinfo: {
                        $cond: {
                            if: { $eq: ['$seriesinfo', null] },
                            then: null,
                            else: {
                                _id: "$seriesinfo._id",
                                type: "$seriesinfo.type",
                                slug: "$seriesinfo.slug",
                                title: "$seriesinfo.title",
                                thumbnail: "$seriesinfo.thumbnail",
                                authorinfo: '$seriesinfo.authorinfo',
                                totalSeason: '$seriesinfo.totalSeason',
                                totalEpisodes: '$seriesinfo.totalEpisodes'
                            }
                        }
                    },
                    videoinfo: {
                        $cond: {
                            if: { $eq: ['$videoinfo', null] },
                            then: null,
                            else: {
                                _id: "$videoinfo._id",
                                slug: "$videoinfo.slug",
                                type: "$videoinfo.type",
                                title: "$videoinfo.title",
                                duration: "$videoinfo.duration",
                                thumbnail: "$videoinfo.thumbnail",
                                authorinfo: "$videoinfo.authorinfo",
                            }
                        }
                    },
                }
            }
        ])

        const category = await Category.findOne({ slug: 'docs-and-films' }).select(['_id']);

        const docsfilms = await Content.aggregate([
            { $match: { category: category._id } },
            { $sort: { _id: -1 } },
            { $limit: 12 },
            {
                $lookup: {
                    from: 'series',
                    localField: 'series',
                    foreignField: '_id',
                    as: 'seriesinfo',
                    pipeline: [
                        {
                            $lookup: {
                                from: 'seasons',
                                localField: '_id',
                                foreignField: 'series',
                                as: 'seasons'
                            }
                        },
                        {
                            $lookup: {
                                from: 'videos',
                                localField: '_id',
                                foreignField: 'series',
                                as: 'episodes'
                            }
                        },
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
                                totalSeason: {
                                    $size: '$seasons'
                                },
                                totalEpisodes: {
                                    $size: '$episodes'
                                },
                                authorinfo: {
                                    $first: '$authorinfo'
                                },
                            }
                        },
                    ]
                }
            },
            {
                $lookup: {
                    from: 'videos',
                    localField: 'video',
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
                    videoinfo: {
                        $first: '$videoinfo'
                    },
                    seriesinfo: {
                        $first: '$seriesinfo'
                    },
                }
            },
            {
                $project: {
                    _id: 1,
                    seriesinfo: {
                        $cond: {
                            if: { $eq: ['$seriesinfo', null] },
                            then: {},
                            else: {
                                _id: "$seriesinfo._id",
                                type: "$seriesinfo.type",
                                slug: "$seriesinfo.slug",
                                title: "$seriesinfo.title",
                                thumbnail: "$seriesinfo.thumbnail",
                                authorinfo: '$seriesinfo.authorinfo',
                                totalSeason: '$seriesinfo.totalSeason',
                                totalEpisodes: '$seriesinfo.totalEpisodes'
                            }
                        }
                    },
                    videoinfo: {
                        $cond: {
                            if: { $eq: ['$videoinfo', null] },
                            then: {},
                            else: {
                                _id: "$videoinfo._id",
                                slug: "$videoinfo.slug",
                                type: "$videoinfo.type",
                                title: "$videoinfo.title",
                                duration: "$videoinfo.duration",
                                thumbnail: "$videoinfo.thumbnail",
                                authorinfo: '$videoinfo.authorinfo',
                            }
                        }
                    },
                }
            }
        ])

        return res.status(200).json({
            success: true,
            data: {
                latest: video[0],
                series: series,
                latestSeries: {
                    series: isSeries[0],
                    episods: episods
                },
                new: docsfilms,
                topics: topics,
                docsfilms: docsfilms,
                watchagain: watchagain,
                more_topics: more_topics,
                topic_videos: topic_videos,
            }
        })
    } catch (err) {
        next(err);
    }
}

exports.GuesHomePageItem = async (req, res, next) => {
    try {
        const series = await Series.aggregate([
            { $sort: { createdAt: -1 } },
            { $limit: 12 },
            {
                $lookup: {
                    from: 'seasons',
                    localField: '_id',
                    foreignField: 'series',
                    as: 'seasons',
                    pipeline: [
                        {
                            $lookup: {
                                from: 'videos',
                                localField: '_id',
                                foreignField: 'season',
                                as: 'episode'
                            }
                        },
                    ]
                },
            },
            {
                $lookup: {
                    from: 'videos',
                    localField: '_id',
                    foreignField: 'series',
                    as: 'videos'
                }
            },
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
                    season: {
                        $first: "$seasons"
                    },
                    authorinfo: {
                        $first: "$authorinfo"
                    },
                    episode: {
                        $first: {
                            $first: "$seasons.episode"
                        }
                    },
                }
            },
            {
                $project: {
                    _id: 1,
                    type: 1,
                    slug: 1,
                    title: 1,
                    banner: 1,
                    thumbnail: 1,
                    season: {
                        title: "$season.title",
                        name: "$season.name",
                    },
                    authorinfo: '$authorinfo',
                    totalEpisode: { $size: '$videos' },
                    episodes: {
                        _id: '$episode._id',
                        type: '$episode.type',
                        title: '$episode.title',
                        episode: '$episode.episode',
                    },
                },
            },
        ]);

        const isSeries = await Series.find().populate('author').sort({ createdAt: -1 }).limit(1).select(['_id', 'title']);

        const episods = await Video.aggregate([
            { $match: { series: new mongoose.Types.ObjectId(isSeries[0]?._id) } },
            { $limit: 12 },
            {
                $lookup: {
                    from: 'series',
                    localField: 'series',
                    foreignField: '_id',
                    as: 'seriesinfo',
                },
            },
            {
                $lookup: {
                    from: 'seasons',
                    localField: 'season',
                    foreignField: '_id',
                    as: 'seasoninfo',
                },
            },
            {
                $addFields: {
                    seriesinfo: {
                        $first: '$seriesinfo'
                    },
                    seasoninfo: {
                        $first: '$seasoninfo'
                    }
                }
            },
            {
                $project: {
                    _id: 1,
                    doc: 1,
                    type: 1,
                    episode: 1,
                    slug: 1,
                    title: 1,
                    thumbnail: 1,
                    duration: 1,
                    series: 1,
                    seriestitle: "$seriesinfo.title",
                    seasontitle: "$seasoninfo.title"
                },
            }
        ]);

        const topics = await Category.find({ type: 'topics', category: { $ne: null } }).sort({ createdAt: -1 }).select(['name', 'image', 'slug', 'type']).limit(12);
        const more_topics = await Category.find({ type: 'topics', category: { $ne: null } }).select(['name', 'image', 'slug', 'type']).limit(12);
        const first_topic = await Category.find({ type: 'topics', category: { $ne: null } }).select(['name', 'image', 'slug', 'type']).limit(1);

        const topic_videos = await Content.aggregate([
            { $match: { category: new mongoose.Types.ObjectId(first_topic[0]._id) } },
            { $sort: { _id: -1 } },
            { $limit: 12 },
            {
                $lookup: {
                    from: 'series',
                    localField: 'series',
                    foreignField: '_id',
                    as: 'seriesinfo',
                    pipeline: [
                        {
                            $lookup: {
                                from: 'seasons',
                                localField: '_id',
                                foreignField: 'series',
                                as: 'seasons'
                            }
                        },
                        {
                            $lookup: {
                                from: 'videos',
                                localField: '_id',
                                foreignField: 'series',
                                as: 'episodes'
                            }
                        },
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
                                totalSeason: {
                                    $size: '$seasons'
                                },
                                totalEpisodes: {
                                    $size: '$episodes'
                                },
                                authorinfo: {
                                    $first: '$authorinfo'
                                },
                            }
                        },
                    ]
                }
            },
            {
                $lookup: {
                    from: 'videos',
                    localField: 'video',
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
                    videoinfo: {
                        $first: '$videoinfo'
                    },
                    seriesinfo: {
                        $first: '$seriesinfo'
                    },
                }
            },
            {
                $project: {
                    _id: 1,
                    seriesinfo: {
                        $cond: {
                            if: { $eq: ['$seriesinfo', null] },
                            then: null,
                            else: {
                                _id: "$seriesinfo._id",
                                type: "$seriesinfo.type",
                                slug: "$seriesinfo.slug",
                                title: "$seriesinfo.title",
                                thumbnail: "$seriesinfo.thumbnail",
                                authorinfo: '$seriesinfo.authorinfo',
                                totalSeason: '$seriesinfo.totalSeason',
                                totalEpisodes: '$seriesinfo.totalEpisodes'
                            }
                        }
                    },
                    videoinfo: {
                        $cond: {
                            if: { $eq: ['$videoinfo', null] },
                            then: null,
                            else: {
                                _id: "$videoinfo._id",
                                slug: "$videoinfo.slug",
                                type: "$videoinfo.type",
                                title: "$videoinfo.title",
                                duration: "$videoinfo.duration",
                                thumbnail: "$videoinfo.thumbnail",
                                authorinfo: "$videoinfo.authorinfo",
                            }
                        }
                    },
                }
            }
        ])

        const category = await Category.findOne({ slug: 'docs-and-films' }).select(['_id']);

        const docsfilms = await Content.aggregate([
            { $match: { category: category._id } },
            { $sort: { _id: -1 } },
            { $limit: 12 },
            {
                $lookup: {
                    from: 'series',
                    localField: 'series',
                    foreignField: '_id',
                    as: 'seriesinfo',
                    pipeline: [
                        {
                            $lookup: {
                                from: 'seasons',
                                localField: '_id',
                                foreignField: 'series',
                                as: 'seasons'
                            }
                        },
                        {
                            $lookup: {
                                from: 'videos',
                                localField: '_id',
                                foreignField: 'series',
                                as: 'episodes'
                            }
                        },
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
                                totalSeason: {
                                    $size: '$seasons'
                                },
                                totalEpisodes: {
                                    $size: '$episodes'
                                },
                                authorinfo: {
                                    $first: '$authorinfo'
                                },
                            }
                        },
                    ]
                }
            },
            {
                $lookup: {
                    from: 'videos',
                    localField: 'video',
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
                    videoinfo: {
                        $first: '$videoinfo'
                    },
                    seriesinfo: {
                        $first: '$seriesinfo'
                    },
                }
            },
            {
                $project: {
                    _id: 1,
                    seriesinfo: {
                        $cond: {
                            if: { $eq: ['$seriesinfo', null] },
                            then: {},
                            else: {
                                _id: "$seriesinfo._id",
                                type: "$seriesinfo.type",
                                slug: "$seriesinfo.slug",
                                title: "$seriesinfo.title",
                                thumbnail: "$seriesinfo.thumbnail",
                                authorinfo: '$seriesinfo.authorinfo',
                                totalSeason: '$seriesinfo.totalSeason',
                                totalEpisodes: '$seriesinfo.totalEpisodes'
                            }
                        }
                    },
                    videoinfo: {
                        $cond: {
                            if: { $eq: ['$videoinfo', null] },
                            then: {},
                            else: {
                                _id: "$videoinfo._id",
                                slug: "$videoinfo.slug",
                                type: "$videoinfo.type",
                                title: "$videoinfo.title",
                                duration: "$videoinfo.duration",
                                thumbnail: "$videoinfo.thumbnail",
                                authorinfo: '$videoinfo.authorinfo',
                            }
                        }
                    },
                }
            }
        ])

        return res.status(200).json({
            success: true,
            data: {
                series: series,
                latestSeries: {
                    series: isSeries[0],
                    episods: episods
                },
                new: docsfilms,
                topics: topics,
                docsfilms: docsfilms,
                more_topics: more_topics,
                topic_videos: topic_videos,
            }
        })
    } catch (err) {
        next(err);
    }
}

exports.UserContinueWatchItems = async (req, res, next) => {
    try {
        const continuewatch = await WatchItem.aggregate([
            { $match: { user: new mongoose.Types.ObjectId(req.user._id), isCompleted: false } },
            { $sort: { createdAt: -1 } },
            { $limit: 12 },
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
                            $lookup: {
                                from: 'videos',
                                localField: "series",
                                foreignField: "series",
                                as: 'episodes',
                            },
                        },
                        {
                            $lookup: {
                                from: 'authors',
                                localField: "author",
                                foreignField: "_id",
                                as: 'authorinfo',
                            },
                        },
                        {
                            $addFields: {
                                seriesinfo: {
                                    $first: '$seriesinfo'
                                },
                                seasoninfo: {
                                    $first: '$seasoninfo'
                                },
                                authorinfo: {
                                    $first: '$authorinfo'
                                },
                                totalEpisodes: {
                                    $size: '$episodes'
                                },
                            }
                        }
                    ]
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
                                currentduration: "$currentduration",
                                authorinfo: "$videoinfo.authorinfo",
                                totalEpisodes: "$videoinfo.totalEpisodes",
                            }
                        }
                    }
                }
            }
        ]);

        return res.status(200).json({
            success: true,
            data: continuewatch
        })
    } catch (err) {
        next(err)
    }
}

exports.UserContinueWatchedItems = async (req, res, next) => {
    try {
        const continuewatch = await WatchItem.aggregate([
            { $match: { user: new mongoose.Types.ObjectId(req.user._id), isCompleted: true } },
            { $sort: { createdAt: -1 } },
            { $limit: 12 },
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
        ]);

        return res.status(200).json({
            success: true,
            data: continuewatch
        })
    } catch (err) {
        next(err)
    }
}

exports.UserWatchItemAction = async (req, res, next) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(422).json({ success: false, error: errors.array()[0].msg });
        }

        const isWatch = await WatchItem.findOne({ user: req.user._id, video: req.body.video });
        if (!isWatch) {
            req.body.user = req.user._id;
            await WatchItem.create(req.body);
            return res.status(200).json({
                success: true,
                msg: 'created'
            })
        }

        await WatchItem.findByIdAndUpdate(isWatch._id, req.body, { new: true });
        return res.status(200).json({
            success: true,
            msg: 'updated'
        })
    } catch (error) {
        next(error)
    }
}

exports.UpdateUserImage = async (req, res, next) => {
    try {
        const bucketName = process.env.GOOGLE_IMAGES_BUCKET;
        if (req.user.image !== null && req.user.image !== undefined) {
            const file = req.user.image.substring(req.user.image.lastIndexOf('/') + 1)
            await storage.bucket(bucketName).file(file).delete();
        }
        if (req.files) {
            const file = req.files.image;
            const name = new Date().getTime() + path.extname(req.files.image.name);
            const filePath = path.join(__dirname, `${name}`);
            const options = {
                destination: `${name}`,
                preconditionOpts: { ifGenerationMatch: 0 },
            };

            file.mv(filePath, async function (err) {
                if (err) {
                    return next(err);
                }

                try {
                    await storage.bucket(bucketName).upload(filePath, options);
                    req.body.image = `${process.env.GOOGLE_IMAGE_URL}${name}`;
                    await User.findByIdAndUpdate(req.user._id, req.body, { new: true });
                    const user = await User.findById(req.user._id).select(['-password']);

                    fs.unlink(filePath, function (err) {
                        if (err) {
                            return next(err);
                        }
                    });
                    return res.status(200).json({
                        success: true,
                        msg: 'Image updated!',
                        user: user
                    })
                } catch (err) {
                    return next(err)
                }
            })
        } else {
            return res.status(422).json({
                success: false,
                error: 'Please select any file!'
            })
        }
    } catch (error) {
        return next(error)
    }
}

exports.UpdateUserInfo = async (req, res, next) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(422).json({ success: false, error: errors.array()[0].msg });
        }

        const isUpdatd = await User.findByIdAndUpdate(req.params.id, req.body, { new: true });
        if (!isUpdatd) {
            return res.status(404).json({
                success: false,
                msg: 'Something went wrong!',
            })
        }
        const user = await User.findById(req.user._id).select(['-password']);
        return res.status(200).json({
            success: true,
            msg: 'Profile updated!',
            user: user
        })
    } catch (error) {
        next(error)
    }
}

exports.UpdateUserPassword = async (req, res, next) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(422).json({ success: false, error: errors.array()[0].msg });
        }

        if (req.body.newpassword !== req.body.confirmpass) {
            return res.status(422).json({ success: false, error: 'Password does not match!' });
        }

        const user = await User.findById(req.params.id);
        if (!user) {
            return res.status(404).json({
                success: false,
                error: 'User does not exist!'
            })
        }

        let matched = await bcrypt.compare(req.body.password, user.password);
        if (!matched) {
            return res.status(404).json({
                success: false,
                error: 'Old password is wrong!'
            })
        }
        const salt = await bcrypt.genSalt(10);
        req.body.password = await bcrypt.hash(req.body.newpassword, salt);
        const isUpdatd = await User.findByIdAndUpdate(req.params.id, req.body, { new: true });
        if (!isUpdatd) {
            return res.status(404).json({
                success: false,
                msg: 'Something went wrong!',
            })
        }
        const userNew = await User.findById(req.user._id).select(['-password']);
        return res.status(200).json({
            success: true,
            msg: 'Password updated!',
            user: userNew
        })
    } catch (error) {
        next(error)
    }
}

exports.GuestHomePageArticles = async (req, res, next) => {
    try {
        const articles = await Article.find().sort({ createdAt: -1 }).limit(4).select(['title', 'thumbnail', 'slug', 'createdAt']);

        return res.status(200).json({
            success: true,
            data: articles
        })
    } catch (err) {
        next(err);
    }
}

exports.TopicVideos = async (req, res, next) => {
    try {
        const content = await Content.aggregate([
            { $match: { category: new mongoose.Types.ObjectId(req.params.id) } },
            { $sort: { _id: -1 } },
            { $limit: 12 },
            {
                $lookup: {
                    from: 'series',
                    localField: 'series',
                    foreignField: '_id',
                    as: 'seriesinfo',
                    pipeline: [
                        {
                            $lookup: {
                                from: 'seasons',
                                localField: '_id',
                                foreignField: 'series',
                                as: 'seasons'
                            }
                        },
                        {
                            $lookup: {
                                from: 'videos',
                                localField: '_id',
                                foreignField: 'series',
                                as: 'episodes'
                            }
                        },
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
                                totalSeason: {
                                    $size: '$seasons'
                                },
                                totalEpisodes: {
                                    $size: '$episodes'
                                },
                                authorinfo: {
                                    $first: '$authorinfo'
                                },
                            }
                        },
                    ]
                }
            },
            {
                $lookup: {
                    from: 'videos',
                    localField: 'video',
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
                    videoinfo: {
                        $first: '$videoinfo'
                    },
                    seriesinfo: {
                        $first: '$seriesinfo'
                    },
                }
            },
            {
                $project: {
                    _id: 1,
                    seriesinfo: {
                        $cond: {
                            if: { $eq: ['$seriesinfo', null] },
                            then: null,
                            else: {
                                _id: "$seriesinfo._id",
                                type: "$seriesinfo.type",
                                slug: "$seriesinfo.slug",
                                title: "$seriesinfo.title",
                                thumbnail: "$seriesinfo.thumbnail",
                                authorinfo: '$seriesinfo.authorinfo',
                                totalSeason: '$seriesinfo.totalSeason',
                                totalEpisodes: '$seriesinfo.totalEpisodes'
                            }
                        }
                    },
                    videoinfo: {
                        $cond: {
                            if: { $eq: ['$videoinfo', null] },
                            then: null,
                            else: {
                                _id: "$videoinfo._id",
                                slug: "$videoinfo.slug",
                                type: "$videoinfo.type",
                                title: "$videoinfo.title",
                                duration: "$videoinfo.duration",
                                thumbnail: "$videoinfo.thumbnail",
                                authorinfo: "$videoinfo.authorinfo",
                            }
                        }
                    },
                }
            }
        ])

        return res.status(200).json({
            success: true,
            data: content
        })
    } catch (err) {
        return next(err)
    }
}