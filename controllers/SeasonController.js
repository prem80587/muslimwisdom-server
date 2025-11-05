const fs = require("fs")
const path = require('path')
const mongoose = require("mongoose")
const Video = require('../models/Video')
const storage = require('../utils/google')
const Season = require('../models/Season')
const Series = require('../models/Series')
const { validationResult } = require('express-validator')

exports.AddSeason = async (req, res, next) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(422).json({ success: false, error: errors.array()[0].msg });
        }
        const exist = await Season.find({ series: req.body.series }).sort({ createdAt: -1 }).limit(1);
        if (!exist[0]) {
            const series = await Series.findById(req.body.series)
            req.body.title = 1;
            req.body.author = series.author;
            req.body.keyword = req.body.name ? req.body.name : null;
            req.body.trailer = req.body.trailer !== "" ? req.body.trailer : null;

            const season = await Season.create(req.body);
            if (!season) {
                return res.status(400).json({ success: false, msg: 'Something went wrong!' })
            }

            if (req.files) {
                const bucketName = process.env.GOOGLE_IMAGES_BUCKET;
                const name = new Date().getTime() + path.extname(req.files.trailer.name);
                const file = req.files.trailer;
                const uploadPath = path.join(__dirname, `${name}`);
                const options = {
                    destination: `${name}`,
                    preconditionOpts: {ifGenerationMatch: 0},
                };
                file.mv(uploadPath, async function (err) {
                    if (err) {
                        return next(err);
                    }

                    try{
                        await storage.bucket(bucketName).upload(uploadPath, options);
                        await Season.findByIdAndUpdate(season._id, { $set: { trailer: `${process.env.GOOGLE_IMAGE_URL}${name}` } }, { new: true });
                        fs.unlink(uploadPath, function (err) {
                            if (err) {
                                return next(err);
                            }
                        });
                    }catch(err){
                        return next(err);
                    }
                });
            }

            return res.status(200).json({ success: true, msg: 'Season saved!' });
        } else {
            const series = await Series.findById(req.body.series)
            req.body.author = series.author;
            req.body.title = exist[0].title + 1;
            req.body.keyword = req.body.name ? req.body.name : null;
            req.body.trailer = req.body.trailer !== "" ? req.body.trailer : null;
            const season = await Season.create(req.body);

            if (!season) {
                return res.status(400).json({ success: false, msg: 'Something went wrong!' })
            }

            if (req.files) {
                const bucketName = process.env.GOOGLE_IMAGES_BUCKET;
                const name = new Date().getTime() + path.extname(req.files.trailer.name);
                const file = req.files.trailer;
                const uploadPath = path.join(__dirname, `${name}`);
                const options = {
                    destination: `${name}`,
                    preconditionOpts: {ifGenerationMatch: 0},
                };
                file.mv(uploadPath, async function (err) {
                    if (err) {
                        return next(err);
                    }

                    try{
                        await storage.bucket(bucketName).upload(uploadPath, options);
                        await Season.findByIdAndUpdate(season._id, { $set: { trailer: `${process.env.GOOGLE_IMAGE_URL}${name}` } }, { new: true });
                        fs.unlink(uploadPath, function (err) {
                            if (err) {
                                return next(err);
                            }
                        });
                    }catch(err){
                        return next(err)
                    }
                });
            }

            return res.status(200).json({ success: true, msg: 'Season saved!' });
        }
    } catch (error) {
        return next(error);
    }
}

exports.EditSeason = async (req, res, next) => {
    try {
        const season = await Season.findById(req.params.id);
        if (!season) {
            return res.status(400).json({
                success: false,
                msg: 'Something went wrong!'
            })
        }

        return res.status(200).json({ success: true, data: season });
    } catch (error) {
        next(error);
    }
}

exports.UpdateSeason = async (req, res, next) => {
    try {
        if (req.files) {
            const bucketName = process.env.GOOGLE_IMAGES_BUCKET;
            const name = new Date().getTime() + path.extname(req.files.trailer.name);
            const file = req.files.trailer;
            const uploadPath = path.join(__dirname, `${name}`);
            const options = {
                destination: `${name}`,
                preconditionOpts: {ifGenerationMatch: 0},
            };
            file.mv(uploadPath, async function (err) {
                if (err) {
                    return next(err);
                }

                try{
                    await storage.bucket(bucketName).upload(uploadPath, options);
                    await Season.findByIdAndUpdate(req.params.id, { $set: { trailer: `${process.env.GOOGLE_IMAGE_URL}${name}` } }, { new: true });
                    fs.unlink(uploadPath, function (err) {
                        if (err) {
                            return next(err);
                        }
                    });
                }catch(err){
                    return next(err)
                }
            });
        }

        const season = await Season.findById(req.params.id);
        if (!season) {
            return res.status(404).json({
                success: false,
                error: 'Something went wrong!'
            })
        }
        if (season?.title === +req.body.name) {
            req.body.name = null;
        }

        const series = await Series.findById(req.body.series)
        req.body.author = series.author;
        req.body.keyword = req.body.name ? req.body.name : null;
        await Season.findByIdAndUpdate(req.params.id, req.body, { new: true });
        return res.status(200).json({
            success: true,
            msg: 'Season updated!'
        });
    } catch (error) {
        return next(error);
    }
}

exports.SeriesSeasonList = async (req, res, next) => {
    try {
        const seasons = await Season.aggregate([
            { $match: { series: new mongoose.Types.ObjectId(req.params.id) } },
            { $sort: { createdAt: -1 } },
            {
                $lookup: {
                    from: 'videos',
                    localField: '_id',
                    foreignField: 'season',
                    as: 'episods'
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
                $lookup: {
                    from: 'series',
                    localField: 'series',
                    foreignField: '_id',
                    as: 'seriesinfo'
                }
            },
            {
                $addFields: {
                    totalEpisodes: {
                        $size: '$episods'
                    },
                    seriesinfo: {
                        $first: '$seriesinfo'
                    },
                    authorinfo: {
                        $first: '$authorinfo'
                    }
                }
            },
            {
                $project: {
                    _id: 1,
                    name: 1,
                    title: 1,
                    trailer: 1,
                    createdAt: 1,
                    authorinfo: {
                        name: "$authorinfo.name",
                    },
                    seriesinfo: {
                        name: "$seriesinfo.title",
                    },
                    totalEpisodes: '$totalEpisodes'
                },
            }
        ]);

        if (seasons.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Seasons does not exist!'
            })
        }
        return res.status(200).json({ success: true, data: seasons });
    } catch (error) {
        next(error);
    }
}

exports.DeleteSeason = async (req, res, next) => {
    try {
        const video = await Video.findOne({ season: req.params.id });
        if (video) {
            return res.status(400).json({
                success: false,
                error: 'This season has some episodes please delete those first!'
            })
        }
        const season = await Season.findById(req.params.id);
        if (!season) {
            return res.status(404).json({
                success: false,
                error: 'Series does not exist!'
            })
        }
        if (season.trailer !== null) {
            const bucketName = process.env.GOOGLE_IMAGES_BUCKET;
            const trailer = season.trailer.substring(season.trailer.lastIndexOf('/') + 1)
            await storage.bucket(bucketName).file(trailer).delete();
        }
        if (season.banner !== null) {
            const bucketName = process.env.GOOGLE_IMAGES_BUCKET;
            const banner = season.banner.substring(season.banner.lastIndexOf('/') + 1)
            await storage.bucket(bucketName).file(banner).delete();
        }
        await Season.findByIdAndDelete(req.params.id);
        return res.status(200).json({ success: true, msg: 'Season Deleted' });
    } catch (error) {
        next(error);
    }
}