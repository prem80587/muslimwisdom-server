const mongoose = require('mongoose')
const Tag = require('../../models/Tag')
const Video = require('../../models/Video')
const Series = require('../../models/Series')
const Season = require('../../models/Season')
const Category = require('../../models/Category')
const Subscribe = require('../../models/Subscribe')
const WatchCritique = require('../../models/WatchCritique')

exports.SeriesList = async (req, res, next) => {
    try {
        const category = await Category.findOne({ slug: req.params.slug }).select('_id');
        const series = await Series.find({ category: category._id });
        if (series.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Series does not exist!',
            })
        }
        return res.status(200).json({ success: true, data: series })
    } catch (error) {
        next(error)
    }
}

exports.SeriesInfo = async (req, res, next) => {
    try {

        const series = await Series.aggregate([
            {
                $match: { slug: req.params.slug }
            },
            {
                $lookup: {
                    from: 'seasons',
                    localField: '_id',
                    foreignField: 'series',
                    as: 'seasons',
                },
            },
            {
                $lookup: {
                    from: 'authors',
                    localField: 'author',
                    foreignField: '_id',
                    as: 'author',
                },
            },
            {
                $lookup: {
                    from: 'videos',
                    localField: '_id',
                    foreignField: 'series',
                    as: 'episods',
                },
            },
            {
                $addFields: {
                    author: {
                        $first: '$author'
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
                    trailer: 1,
                    subtitle: 1,
                    description: 1,
                    author: {
                        _id: '$author._id',
                        name: '$author.name',
                    },
                    seasons: "$seasons",
                    totalSeasons: { $size: '$seasons' },
                    totalEpisode: { $size: '$episods' },
                },
            },
        ]);
        if (!series?.length) {
            return res.status(404).json({
                success: false,
                error: 'Series does not exist!',
            })
        }
        const season = req.query.season ? req.query.season : 1;
        const activeSeason = await Season.findOne({ series: series[0]._id, title: season }).select(['title', '_id', 'trailer']);
        if (!activeSeason) {
            return res.status(200).json({ success: true, data: series[0], videos: [], activeseason: activeSeason })
        }
        const videos = await Video.find({ season: activeSeason._id }).populate('author').select(['-video', '-audio', '-preview', '-banner', '-description']);
        return res.status(200).json({ success: true, data: series[0], videos: videos, activeseason: activeSeason })
    } catch (error) {
        next(error)
    }
}

exports.UserSeriesInfo = async (req, res, next) => {
    try {
        const series = await Subscribe.findOne({ series: req.params.id, user: req.user._id });
        if (!series) {
            return res.status(200).json({
                success: true,
                data: {},
            })
        }

        return res.status(200).json({
            success: true,
            data: series
        })
    } catch (error) {
        next(error)
    }
}

exports.SingleEpisode = async (req, res, next) => {
    try {
        const video = await Video.findOne({ slug: req.params.vslug }).populate('season', 'title _id').populate('series', 'title _id slug').populate('author', 'name _id');

        const related = await Video.find({ season: video.season }).populate('season', 'title _id').populate('series', 'title _id slug').populate('author', 'name _id').select(['-video', '-description', '-banner', '-preview']);
        if (!video) {
            return res.status(404).json({
                success: false,
                error: 'Video does not exist!',
            })
        }
        const WatchCritiqueItem = await WatchCritique.findOne({ video: video?._id });
        const tags = await Tag.findOne({ video: video?._id }).select(['keyword', 'type']);
        if (video.video !== null && video.video !== '') {
            video.video = true
        }
        return res.status(200).json({ success: true, data: { video, related, WatchCritique: WatchCritiqueItem, tags: tags } })
    } catch (error) {
        next(error)
    }
}

exports.SubscribeUnSubscribeSeries = async (req, res, next) => {
    try {
        if (!req.params.series || !req.params.status) {
            return res.status(422).json({
                success: true,
                error: 'Invalid series & user!',
            })
        }

        const isSubscribed = await Subscribe.findOne({ series: req.params.series, user: req.user._id });
        if (!isSubscribed) {
            await Subscribe.create({
                status: +req.params.status,
                user: req.user._id,
                series: req.params.series,
            });
            return res.status(200).json({
                success: true,
                msg: +req.params.status === 1 ? 'Series subscribed!' : 'Series unsubscribed!',
            })
        }

        const isUpdated = await Subscribe.findByIdAndUpdate(isSubscribed._id, {
            series: req.params.series,
            status: +req.params.status,
            user: req.params.user,
            updatedAt: Date.now
        }, { new: true });

        if (!isUpdated) {
            return res.status(404).json({
                success: false,
                error: 'Something went wrong!',
            })
        }

        return res.status(200).json({
            success: true,
            msg: +req.params.status === 1 ? 'Series subscribed!' : 'Series unsubscribed!',
        })


    } catch (error) {
        console.log(error)
        next(error)
    }
}

exports.SubscribedItems = async (req, res, next) => {
    try {
        const videos = await Subscribe.aggregate([
            {
                $match: { user: new mongoose.Types.ObjectId(req.user._id), status: 1 }
            },
            { $sort: { createdAt: -1 } },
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
                                localField: 'series',
                                foreignField: 'series',
                                as: 'seasons'
                            }
                        },
                        {
                            $lookup: {
                                from: 'videos',
                                localField: 'video',
                                foreignField: '_id',
                                as: 'episods'
                            }
                        },
                        {
                            $addFields: {
                                totalSeason: {
                                    $size: '$seasons'
                                },
                                totalEpisodes: {
                                    $size: '$episods'
                                }
                            }
                        }
                    ]
                }
            },
            {
                $addFields: {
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
                                totalSeason: '$seriesinfo.totalSeason',
                                totalEpisodes: '$seriesinfo.totalEpisodes'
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
