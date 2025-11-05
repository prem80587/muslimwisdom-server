const mongoose = require('mongoose');
const Video = require('../../models/Video')
const Author = require('../../models/Author')
const Series = require('../../models/Series')

exports.AppSearch = async (req, res, next) => {
    try {
        if (req.query.text !== '') {
            const videos = await Video.find({
                $or: [
                    { keyword: { $regex: req.query.text.toLowerCase() } }
                ]
            }).populate('author').select(['title', 'slug', 'type', 'episode']);
            const authors = await Author.find({
                $or: [
                    { name: { $regex: req.query.text.toLowerCase() } }
                ]
            });
            const series = await Series.find({
                $or: [
                    { keyword: { $regex: req.query.text.toLowerCase() } }
                ]
            }).populate('author').select(['title', 'slug', 'type']);
            return res.status(200).json({
                success: true,
                data: [...videos, ...series, ...authors]
            })
        }
        return res.status(200).json({
            success: true,
            data: []
        })
    } catch (error) {
        next(error)
    }
}

exports.SeriesSorting = async (req, res, next) => {
    try {

        const series = await Series.aggregate([
            { $sort: { title: req.params.text === 'A' ? 1 : -1 } },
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
                    from: 'videos',
                    localField: '_id',
                    foreignField: 'series',
                    as: 'episods',
                },
            },
            {
                $addFields: {
                    authorinfo: {
                        $first: "$authorinfo"
                    }
                }
            },
            {
                $project: {
                    _id: 1,
                    type: 1,
                    slug: 1,
                    title: 1,
                    trailer: 1,
                    thumbnail: 1,
                    authorinfo: "$authorinfo",
                    totalSeasons: { $size: '$seasons' },
                    totalEpisode: { $size: '$episods' },
                },
            },
        ]);

        return res.status(200).json({
            success: true,
            data: series
        })
    } catch (error) {
        next(error)
    }
}

exports.SearchContent = async (req, res, next) => {
    try {
        if (req.query.text !== '') {
            const author = await Author.find({
                $or: [
                    { name: { $regex: req.query.text.toLowerCase() } }
                ]
            });

            const videos = await Video.find({
                $or: [
                    { keyword: { $regex: req.query.text.toLowerCase() } }
                ]
            }).populate('series', 'title slug').populate('author').select(['title', 'slug', 'episode', 'thumbnail', 'type', 'duration']);

            const series = await Series.aggregate([
                { $match: { keyword: { $regex: req.query.text.toLowerCase() } } },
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
                        from: 'videos',
                        localField: '_id',
                        foreignField: 'series',
                        as: 'episods',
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
                    $addFields: {
                        author: {
                            $first: "$author"
                        }
                    }
                },
                {
                    $project: {
                        _id: 1,
                        type: 1,
                        slug: 1,
                        title: 1,
                        thumbnail: 1,
                        author: "$author",
                        totalSeasons: { $size: '$seasons' },
                        totalEpisode: { $size: '$episods' },
                    },
                },
            ]);
            return res.status(200).json({
                success: true,
                data: [...videos, ...series, ...author]
            })
        }
        return res.status(200).json({
            success: true,
            data: []
        })
    } catch (err) {
        next(err)
    }
}

exports.VideosSorting = async (req, res, next) => {
    try {

        const videos = await Video.aggregate([
            // {
            //     $unionWith: {
            //         coll: 'videos',
            //         pipeline: [
            //             { 
            //                 $project: { 
            //                     type:1,
            //                     slug:1 ,
            //                     title: 1,
            //                     thumbnail: 1,
            //                 } 
            //             },
            //         ],
            //     },
            // },
            {
                $unionWith: {
                    coll: 'series',
                    pipeline: [
                        {
                            $project: {
                                slug: 1,
                                type: 1,
                                title: 1,
                                thumbnail: 1,
                            }
                        },
                    ],
                },
            },
            { $sort: { title: req.params.text === 'A' ? 1 : -1 } },
            {
                $project: {
                    slug: 1,
                    type: 1,
                    title: 1,
                    episode: 1,
                    thumbnail: 1,
                }
            },
        ]);

        return res.status(200).json({
            success: true,
            data: videos
        })
    } catch (error) {
        next(error)
    }
}

exports.AuthorContent = async (req, res, next) => {
    try {
        const author = await Author.findOne({ slug: req.params.author });
        if (!author) {
            return res.status(200).json({ success: true, data: [] })
        }

        const videos = await Video.aggregate([
            { $match: { author: new mongoose.Types.ObjectId(author._id) } },
            { $sort: { createdAt: -1 } },
            { $limit: 12 },
            {
                $project: {
                    type: 1,
                    slug: 1,
                    title: 1,
                    thumbnail: 1,
                    duration: 1,
                }
            }
        ])

        return res.status(200).json({ success: true, data: {videos, author} })
    } catch (error) {
        return next(error)
    }
}

