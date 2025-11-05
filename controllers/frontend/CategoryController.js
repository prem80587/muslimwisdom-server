const Tag = require('../../models/Tag')
const Video = require('../../models/Video')
const Author = require('../../models/Author')
const Series = require('../../models/Series')
const HContent = require('../../models/HContent')
const Content = require('../../models/Content')
const Article = require('../../models/Article')
const Category = require('../../models/Category')
const WatchCritique = require('../../models/WatchCritique')

exports.CategoryList = async (req, res, next) => {
    try {
        const categories = await Category.aggregate([
            { $match: { category: null } },
            {
                $graphLookup: {
                    from: 'categories',
                    startWith: '$_id',
                    connectFromField: '_id',
                    connectToField: 'category',
                    as: 'subcategories',
                    depthField: 'level'
                }
            },
        ]);

        const routecats = await Category.find();

        if (categories.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Categories does not exist!',
            })
        }

        return res.status(200).json({ success: true, data: categories, routecats: routecats })
    } catch (error) {
        next(error);
    }
}

exports.CategoryContent = async (req, res, next) => {
    try {
        const category = await Category.findOne({ slug: req.params.slug });

        if (!category) {
            return res.status(404).json({
                success: false,
                error: `Category does'nt exist in our database!`,
            })
        }

        if (category?.type === 'scholars') {
            const perPage = 10;
            const totalRecords = await Author.count();
            const pages = Math.ceil(totalRecords / perPage);
            const pageNumber = req.query.page === null ? 1 : req.query.page;
            const startFrom = (pageNumber - 1) * perPage;
            const authors = await Author.find().select(['-about'])
                .sort({ createdAt: -1 })
                .skip(startFrom)
                .limit(perPage);
            if (!authors?.length) {
                return res.status(404).json({
                    success: false,
                    error: `Authors does not exist!`,
                });
            }

            return res.status(200).json({
                success: true,
                data: authors,
                pages: pages,
                current: pageNumber,
                total: totalRecords,
            });
        }

        if (category?.slug === 'new' && category?.type === 'videos') {
            const videos = await Video.aggregate([
                { $sort: { createdAt: -1 } },
                { $limit: 12 },
                {
                    $lookup: {
                        from: 'videos',
                        localField: '_id',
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
                                    slug: "$videoinfo.slug",
                                    type: "$videoinfo.type",
                                    title: "$videoinfo.title",
                                    duration: "$videoinfo.duration",
                                    thumbnail: "$videoinfo.thumbnail",
                                    authorinfo: '$videoinfo.authorinfo'
                                }
                            }
                        },
                    }
                }
            ]);
            return res.status(200).json({ success: true, data: videos })
        }

        if (category?.type === 'videos') {
            const perPage = 12;
            const totalRecords = await Content.countDocuments({ category: category._id });
            const pages = Math.ceil(totalRecords / perPage);
            const pageNumber = (!req.query.page) ? 1 : parseInt(req.query.page, 10);
            const startFrom = (pageNumber - 1) * perPage;

            const videos = await Content.aggregate([
                { $match: { category: category._id } },
                { $sort: { _id: -1 } },
                { $skip: startFrom },
                { $limit: perPage },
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
                                    authorinfo: '$videoinfo.authorinfo'
                                }
                            }
                        },
                    }
                }
            ])
            return res.status(200).json({
                success: true,
                data: videos,
                pages: pages,
                current: pageNumber,
                total: totalRecords,
            })
        }

        if (category?.type === 'topics') {
            if (category.category == null) {
                const categories = await Category.aggregate([
                    { $match: { category: category._id } },
                    {
                        $graphLookup: {
                            from: 'categories',
                            startWith: '$_id',
                            connectFromField: '_id',
                            connectToField: 'category',
                            as: 'subcategories',
                            depthField: 'level'
                        }
                    },
                ]);
                return res.status(200).json({ success: true, data: categories })
            }

            const videos = await Content.aggregate([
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
                                    authorinfo: "$videoinfo.authorinfo",
                                }
                            }
                        },
                    }
                }
            ])
            return res.status(200).json({ success: true, data: videos })
        }

        if (category?.type === 'series') {
            const perPage = 12;
            const totalRecords = await Series.countDocuments();
            const pages = Math.ceil(totalRecords / perPage);
            const pageNumber = (!req.query.page) ? 1 : parseInt(req.query.page, 10);
            const startFrom = (pageNumber - 1) * perPage;

            const series = await Series.aggregate([
                { $sort: { _id: -1 } },
                { $skip: startFrom },
                { $limit: perPage },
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
                        as: 'authorinfo',
                    },
                },
                {
                    $addFields: {
                        authorinfo: {
                            $first: '$authorinfo'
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
                        authorinfo: '$authorinfo',
                        totalSeasons: { $size: '$seasons' },
                        totalEpisode: { $size: '$episods' },
                    },
                },
            ]);

            return res.status(200).json({
                success: true,
                data: series,
                pages: pages,
                current: pageNumber,
                total: totalRecords,
            });

        }

    } catch (error) {
        next(error);
    }
}

exports.CategoryVideo = async (req, res, next) => {
    try {
        const video = await Video.findOne({ slug: req.params.slug }).populate('season', 'title _id').populate('author', 'name').select(['-video', '-thumbnail', '-docs', '-audio']);

        if (!video) {
            return res.status(404).json({
                success: false,
                error: 'Video does not exist!',
            })
        }

        const WatchCritiqueItem = await WatchCritique.findOne({ video: video?._id });
        const tags = await Tag.findOne({ video: video?._id }).select(['keyword', 'type']);
        const videos = await Video.find({ category: video.category }).select(['-video', '-banner']).populate('author', 'name').limit(8);
        return res.status(200).json({ success: true, data: video, realted: videos, WatchCritique: WatchCritiqueItem, tags: tags })

    } catch (error) {
        next(error);
    }
}

exports.ArticlesList = async (req, res, next) => {
    try {
        const articles = await Article.find().sort({ createdAt: -1 }).select(['title', 'thumbnail', 'slug']);

        if (!articles?.length) {
            return res.status(404).json({
                success: false,
                error: 'Article does not exist!',
            })
        }
        return res.status(200).json({ success: true, data: articles })

    } catch (error) {
        next(error);
    }
}

exports.SingleArticle = async (req, res, next) => {
    try {
        const article = await Article.findOne({ slug: req.params.slug }).populate('author', 'name').populate('category', 'name slug').select(['-thumbnail', '-slug']);

        if (!article) {
            return res.status(404).json({
                success: false,
                error: 'Article does not exist!',
            })
        }
        const articles = await Article.find({ category: article.category, _id: { $ne: article?._id } }).limit(3).select(['title', 'thumbnail', 'slug']);
        return res.status(200).json({ success: true, data: article, related: articles })

    } catch (error) {
        next(error);
    }
}

exports.GuestHomeVideosList = async (req, res, next) => {
    try {
        const videos = await HContent.find().sort({ _id: -1 });
        return res.status(200).json({ success: true, data: videos })
    } catch (error) {
        next(error);
    }
}