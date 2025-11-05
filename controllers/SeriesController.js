const fs = require("fs")
const path = require('path')
const sharp = require('sharp')
const slugify = require('slugify')
const mongoose = require("mongoose")
const Video = require('../models/Video')
const Series = require('../models/Series')
const storage = require('../utils/google')
const Season = require('../models/Season')
const Content = require('../models/Content')
const { validationResult } = require('express-validator')

exports.AddSeries = async (req, res, next) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(422).json({ success: false, error: errors.array()[0].msg });
        }
        if (req.files !== null) {
            if (!req.files.thumbnail) {
                return res.status(422).json({ success: false, error: 'Thumbnail should be selected!' })
            }

            if (req.files.banner) {
                const data = await sharp(req.files.banner.data).metadata();
                if (data.width > 1400 || data.width < 1400) {
                    return res.status(400).json({ success: false, error: 'Banner image dimentions should be 1400px*300px !' });
                }

                if (data.height > 300 || data.height < 300) {
                    return res.status(400).json({ success: false, error: 'Banner image dimentions should be 1400px*300px !' });
                }
            }

            if (req.files.thumbnail) {
                const data = await sharp(req.files.thumbnail.data).metadata();
                if (data.width > 250 || data.width < 250) {
                    return res.status(400).json({ success: false, error: 'Thumbnail image dimentions should be 250px*150px !' });
                }

                if (data.height > 150 || data.height < 150) {
                    return res.status(400).json({ success: false, error: 'Thumbnail image dimentions should be 250px*150px !' });
                }
            }

            const bucketName = process.env.GOOGLE_IMAGES_BUCKET;

            if (req.files.banner) {
                const file = req.files.banner;
                const name = new Date().getTime() + path.extname(req.files.banner.name);
                const uploadPath = path.join(__dirname, `${name}`);
                const options = {
                    destination: `${name}`,
                    preconditionOpts: { ifGenerationMatch: 0 },
                };
                await file.mv(uploadPath);
                await storage.bucket(bucketName).upload(uploadPath, options);
                fs.unlink(uploadPath, function (err) {
                    if (err) {
                        return next(err);
                    }
                });
                req.body.banner = `${process.env.GOOGLE_IMAGE_URL}${name}`;


            }

            if (req.files.thumbnail) {
                const file = req.files.thumbnail;
                const name = new Date().getTime() + path.extname(req.files.thumbnail.name);
                const uploadPath = path.join(__dirname, `${name}`);
                const options = {
                    destination: `${name}`,
                    preconditionOpts: { ifGenerationMatch: 0 },
                };
                await file.mv(uploadPath);
                await storage.bucket(bucketName).upload(uploadPath, options);
                fs.unlink(uploadPath, function (err) {
                    if (err) {
                        return next(err);
                    }
                });

                req.body.thumbnail = `${process.env.GOOGLE_IMAGE_URL}${name}`;
            }

            const category = req.body.category;
            const topic = req.body.topic;
            req.body.category = null;
            req.body.topic = null;
            req.body.keyword = req.body.title;
            req.body.slug = slugify(req.body.title.trim(), '-');
            const series = await Series.create(req.body);

            if (!series) {
                return res.status(400).json({ success: false, msg: 'Something went wrong!' })
            }

            const categories = category.split(",").concat(topic.split(","))
            for (let x of categories) {
                await Content.create({ category: x, series: series._id });
            }
            return res.status(200).json({ success: true, data: 'Series saved!' });
        } else {
            return res.status(422).json({ success: false, error: 'Thumbnail should be selected!' })
        }
    } catch (error) {
        next(error)
    }
}

exports.ListSeries = async (req, res, next) => {
    try {
        const perPage = 10;
        const totalRecords = await Series.count();
        const pages = Math.ceil(totalRecords / perPage);
        const pageNumber = (req.query.page === null) ? 1 : req.query.page;
        const startFrom = (pageNumber - 1) * perPage;
        const series = await Series.aggregate([
            { $sort: { createdAt: -1 } },
            { $skip: startFrom },
            { $limit: perPage },
            { $addFields: { v: 0 } },
            {
                $lookup: {
                    from: 'authors',
                    localField: 'author',
                    foreignField: '_id',
                    as: 'authorInfo',
                },
            },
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
                    as: 'videos'
                }
            },
            {
                $lookup: {
                    from: 'contents',
                    localField: '_id',
                    foreignField: 'series',
                    as: 'contents',
                    pipeline: [
                        {
                            $lookup: {
                                from: 'categories',
                                localField: 'category',
                                foreignField: '_id',
                                as: 'cagegoryInfo',
                            },
                        },
                        {
                            $addFields: {
                                cagegoryInfo: {
                                    $first: '$cagegoryInfo'
                                }
                            }
                        },
                        {
                            $project: {
                                _id: 1,
                                type: "$cagegoryInfo.type",
                                category: "$cagegoryInfo.name"
                            },
                        }
                    ]
                },
            },
            {
                $addFields: {
                    authorInfo: {
                        $first: '$authorInfo'
                    },
                    totalSeason: {
                        $size: '$seasons'
                    },
                    totalEpisodes: {
                        $size: '$videos'
                    }
                }
            },
            {
                $project: {
                    _id: 1,
                    title: 1,
                    season: 1,
                    thumbnail: 1,
                    createdAt: 1,
                    contents: "$contents",
                    authorInfo: {
                        _id: "$authorInfo._id",
                        name: "$authorInfo.name",
                    },
                    totalSeason: '$totalSeason',
                    totalEpisodes: '$totalEpisodes'
                },
            }
        ])
        if (series.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Sereis are does not exist in our database!',
            })
        }

        return res.status(200).json({
            success: true,
            data: series,
            pages: pages,
            current: pageNumber,
            total: totalRecords,
        })
    } catch (error) {
        next(error);
    }
}

exports.DropdownSeries = async (req, res, next) => {
    try {
        const series = await Series.find();
        if (!series?.length) {
            return res.status(404).json({
                success: false,
                error: 'Series does not exist!'
            })
        }
        return res.status(200).json({
            success: true,
            data: series,
        });
    } catch (err) {

    }
}

exports.EditSeries = async (req, res, next) => {
    try {
        const series = await Series.findById(req.params.id).populate('author', '_id name');
        const categories = await Content.aggregate([
            {
                $match: { series: new mongoose.Types.ObjectId(req.params.id) }
            },
            {
                $lookup: {
                    from: 'categories',
                    localField: 'category',
                    foreignField: '_id',
                    as: 'cagegoryInfo',
                },
            },
            {
                $addFields: {
                    cagegoryInfo: {
                        $first: '$cagegoryInfo'
                    }
                }
            },
            {
                $project: {
                    _id: "$cagegoryInfo._id",
                    name: "$cagegoryInfo.name",
                    type: "$cagegoryInfo.type"
                },
            }
        ]);
        if (!series) {
            return res.status(404).json({
                success: false,
                error: 'Series does not exist!'
            })
        }
        return res.status(200).json({ success: true, data: series, categories: categories });
    } catch (error) {
        next(error);
    }
}

exports.UpdateSeries = async (req, res, next) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(422).json({ success: false, error: errors.array()[0].msg });
        }

        const series = await Series.findById(req.params.id);
        if (!series) {
            return res.status(404).json({
                success: false,
                error: 'Series does not exist!'
            })
        }

        if (req.files) {
            if (req.files.banner) {
                const data = await sharp(req.files.banner.data).metadata();
                if (data.width > 1400 || data.width < 1400) {
                    return res.status(400).json({ success: false, error: 'Banner image dimentions should be 1400px*300px !' });
                }

                if (data.height > 300 || data.height < 300) {
                    return res.status(400).json({ success: false, error: 'Banner image dimentions should be 1400px*300px !' });
                }
            }

            if (req.files.thumbnail) {
                const data = await sharp(req.files.thumbnail.data).metadata();
                if (data.width > 250 || data.width < 250) {
                    return res.status(400).json({ success: false, error: 'Thumbnail image dimentions should be 250px*150px !' });
                }

                if (data.height > 150 || data.height < 150) {
                    return res.status(400).json({ success: false, error: 'Thumbnail image dimentions should be 250px*150px !' });
                }
            }

            const bucketName = process.env.GOOGLE_IMAGES_BUCKET;

            if (req.files.banner) {
                const file = req.files.banner;
                const name = new Date().getTime() + path.extname(req.files.banner.name);
                const uploadPath = path.join(__dirname, `${name}`);
                const options = {
                    destination: `${name}`,
                    preconditionOpts: { ifGenerationMatch: 0 },
                };
                file.mv(uploadPath, async function (err) {
                    if (err) {
                        return next(err);
                    }

                    try {
                        await storage.bucket(bucketName).upload(uploadPath, options);
                        await Series.findByIdAndUpdate(req.params.id, { $set: { banner: `${process.env.GOOGLE_IMAGE_URL}${name}` } }, { new: true });
                        fs.unlink(uploadPath, function (err) {
                            if (err) {
                                return next(err);
                            }
                        });
                    } catch (err) {
                        return next(err)
                    }
                })
            }

            if (req.files.thumbnail) {
                const file = req.files.thumbnail;
                const name = new Date().getTime() + path.extname(req.files.thumbnail.name);
                const uploadPath = path.join(__dirname, `${name}`);
                const options = {
                    destination: `${name}`,
                    preconditionOpts: { ifGenerationMatch: 0 },
                };
                file.mv(uploadPath, async function (err) {
                    if (err) {
                        return next(err);
                    }

                    try {
                        await storage.bucket(bucketName).upload(uploadPath, options);
                        await Series.findByIdAndUpdate(req.params.id, { $set: { thumbnail: `${process.env.GOOGLE_IMAGE_URL}${name}` } }, { new: true });
                        fs.unlink(uploadPath, function (err) {
                            if (err) {
                                return next(err);
                            }
                        });
                    } catch (err) {
                        return next(err)
                    }
                })
            }
        }

        const category = req.body.category;
        const topic = req.body.topic;
        req.body.category = null;
        req.body.topic = null;
        req.body.keyword = req.body.title;
        req.body.slug = slugify(req.body.title.trim(), '-');
        req.body.banner = req.body.banner === '' ? null : req.body.banner;
        const updated = await Series.updateOne({ _id: req.params.id }, req.body, { new: true });
        if (!updated) {
            return res.status(400).json({ success: false, msg: 'Something went wrong!' })
        }
        const isDeleted = await Content.deleteMany({ series: req.params.id });
        if (!isDeleted) {
            return res.status(400).json({ success: false, msg: 'Something went wrong, when updating category!' })
        }
        const categories = category.split(",").concat(topic.split(","))
        for (let x of categories) {
            await Content.create({ category: x, series: series._id });
        }
        return res.status(200).json({ success: true, data: 'Series updated!' });
    } catch (error) {
        next(error);
    }
}

exports.DeleteSeries = async (req, res, next) => {
    try {
        const series = await Series.findById(req.params.id);
        if (!series) {
            return res.status(404).json({
                success: false,
                error: 'Series does not exist!'
            })
        }

        const season = await Season.find({ series: req.params.id }).select('trailer');
        if (season.length > 0) {
            await Promise.all(season.map(async (item) => {
                if (item.trailer !== "" && item.trailer !== null) {
                    const bucketName = process.env.GOOGLE_IMAGES_BUCKET;
                    const trailer = item.trailer.substring(item.trailer.lastIndexOf('/') + 1)
                    await storage.bucket(bucketName).file(trailer).delete();
                }
            }))
            await Season.deleteMany({ series: req.params.id })
        }

        const video = await Video.find({ series: req.params.id }).select(['docs', 'preview', 'video', 'audio', 'thumbnail', 'banner']);
        if (video.length > 0) {
            await Promise.all(video.map(async (value) => {
                if (value.preview !== null && value.preview !== "") {
                    const bucketName = process.env.GOOGLE_IMAGES_BUCKET;
                    const preview = value.preview.substring(value.preview.lastIndexOf('/') + 1)
                    await storage.bucket(bucketName).file(preview).delete();
                }
                if (value.video !== null && value.video !== "") {
                    const bucketName = process.env.GOOGLE_VIDEO_BUCKET;
                    await storage.bucket(bucketName).file(value.video).delete();
                }
                if (value.thumbnail !== null && value.thumbnail !== "") {
                    const bucketName = process.env.GOOGLE_IMAGES_BUCKET;
                    const thumb = value.thumbnail.substring(value.thumbnail.lastIndexOf('/') + 1)
                    await storage.bucket(bucketName).file(thumb).delete();
                }
                if (value.banner !== null && value.banner !== "") {
                    const bucketName = process.env.GOOGLE_IMAGES_BUCKET;
                    const banner = value.banner.substring(value.banner.lastIndexOf('/') + 1)
                    await storage.bucket(bucketName).file(banner).delete();
                }
            }))

            await Video.deleteMany({ series: req.params.id })
        }

        if (series.thumbnail !== null && series.thumbnail !== "") {
            const bucketName = process.env.GOOGLE_IMAGES_BUCKET;
            const thumbnail = series.thumbnail.substring(series.thumbnail.lastIndexOf('/') + 1)
            await storage.bucket(bucketName).file(thumbnail).delete();
        }
        if (series.banner !== null && series.banner !== "") {
            const bucketName = process.env.GOOGLE_IMAGES_BUCKET;
            const banner = series.banner.substring(series.banner.lastIndexOf('/') + 1)
            await storage.bucket(bucketName).file(banner).delete();
        }
        await Content.deleteMany({ series: req.params.id })
        await Series.findByIdAndDelete(req.params.id);
        return res.status(200).json({ success: true, msg: 'Series Deleted' });
    } catch (error) {
        console.log(error)
        next(error);
    }
}

exports.SearchSeries = async (req, res, next) => {
    try {
        const perPage = 10;
        const totalRecords = await Series.count({ keyword: { $regex: req.query.text.toLowerCase() } });
        const pages = Math.ceil(totalRecords / perPage);
        const pageNumber = (req.query.page === null) ? 1 : req.query.page;
        const startFrom = (pageNumber - 1) * perPage;
        const series = await Series.aggregate([
            { $match: { keyword: { $regex: req.query.text.toLowerCase() } } },
            { $sort: { createdAt: -1 } },
            { $skip: startFrom },
            { $limit: perPage },
            { $addFields: { v: 0 } },
            {
                $lookup: {
                    from: 'authors',
                    localField: 'author',
                    foreignField: '_id',
                    as: 'authorInfo',
                },
            },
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
                    as: 'videos'
                }
            },
            {
                $lookup: {
                    from: 'contents',
                    localField: '_id',
                    foreignField: 'series',
                    as: 'contents',
                    pipeline: [
                        {
                            $lookup: {
                                from: 'categories',
                                localField: 'category',
                                foreignField: '_id',
                                as: 'cagegoryInfo',
                            },
                        },
                        {
                            $addFields: {
                                cagegoryInfo: {
                                    $first: '$cagegoryInfo'
                                }
                            }
                        },
                        {
                            $project: {
                                _id: 1,
                                type: "$cagegoryInfo.type",
                                category: "$cagegoryInfo.name"
                            },
                        }
                    ]
                },
            },
            {
                $addFields: {
                    authorInfo: {
                        $first: '$authorInfo'
                    },
                    totalSeason: {
                        $size: '$seasons'
                    },
                    totalEpisodes: {
                        $size: '$videos'
                    }
                }
            },
            {
                $project: {
                    _id: 1,
                    title: 1,
                    season: 1,
                    thumbnail: 1,
                    createdAt: 1,
                    contents: "$contents",
                    authorInfo: {
                        _id: "$authorInfo._id",
                        name: "$authorInfo.name",
                    },
                    totalSeason: '$totalSeason',
                    totalEpisodes: '$totalEpisodes'
                },
            }
        ])
        if (series.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Sereis are does not exist in our database!',
            })
        }

        return res.status(200).json({
            success: true,
            data: series,
            pages: pages,
            current: pageNumber,
            total: totalRecords,
        })
    } catch (error) {
        next(error);
    }
}

exports.UpdateRecomendedSeries = async (req, res, next) => {
    try {
        const series = await Series.findById(req.params.id);
        if (!series) {
            return res.status(404).json({
                success: false,
                error: 'Series does not exist!'
            })
        }

        await Series.findByIdAndUpdate(req.params.id, { isRecomended: req.body.status }, { new: true });
        return res.status(200).json({
            success: true,
        })
    } catch (error) {
        return next(error);
    }
}

exports.RecomendedSeries = async (req, res, next) => {
    try {
        const series = await Series.find({ isRecomended: true }).populate('author', '-about').sort({ createdAt: -1 }).limit(12);
        return res.status(200).json({
            success: true,
            data: series
        })
    } catch (error) {
        return next(error);
    }
}