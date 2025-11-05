const fs = require("fs")
const path = require('path')
const sharp = require('sharp')
const slugify = require('slugify')
const OpenAIApi = require("openai")
const mongoose = require("mongoose")
const Tag = require('../models/Tag')
const PDFParser = require('pdf-parse')
const Video = require('../models/Video')
const Quaran = require('../models/Quaran')
const Series = require('../models/Series')
const storage = require('../utils/google')
const Content = require('../models/Content')
const WatchItem = require('../models/WatchItem')
const WatchAgain = require('../models/WatchAgain')
const WatchLater = require('../models/WatchLater')
const WatchHistory = require('../models/WatchHistory')
const WatchCritique = require('../models/WatchCritique')
const { validationResult } = require('express-validator')
const { getVideoDurationInSeconds } = require('get-video-duration')
const openai = new OpenAIApi({ apiKey: process.env.OPENAI_API_KEY });

exports.AddVideo = async (req, res, next) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(422).json({ success: false, error: errors.array()[0].msg });
        }

        const category = req.body.category;
        const topic = req.body.topic;
        req.body.category = null;
        req.body.topic = null;
        req.body.keyword = req.body.title;
        req.body.slug = slugify(req.body.title.trim(), '-');
        const video = await Video.create(req.body);
        if (!video) {
            return res.status(400).json({ success: false, msg: 'Something went wrong!' })
        }

        const critiques = req.body.watchcritiques;
        if (critiques.length > 0) {
            critiques.forEach(async (item) => {
                await WatchCritique.create({ watchcritique: item, video: video._id })
            })
        }

        const englishtags = req.body.englishtags;
        if (englishtags.length > 0) {
            englishtags.forEach(async (item) => {
                await Tag.create({ video: video._id, keyword: item, type: 'english' })
            })
        }

        const arabictags = req.body.arabictags;
        if (arabictags.length > 0) {
            arabictags.forEach(async (item) => {
                await Tag.create({ video: video._id, keyword: item, type: 'arabic' })
            })
        }

        const categories = category.concat(topic)
        for (let x of categories) {
            await Content.create({ category: x, video: video._id });
        }

        setTimeout(() => {
            GetContentFromAssistent(video._id)
        }, 10000)

        return res.status(200).json({ success: true, data: 'Video saved!' });
    } catch (error) {
        next(error);
    }
}

exports.ListVideo = async (req, res, next) => {
    try {
        const perPage = 10;
        const totalRecords = await Video.count();
        const pages = Math.ceil(totalRecords / perPage);
        const pageNumber = (req.query.page === null) ? 1 : req.query.page;
        const startFrom = (pageNumber - 1) * perPage;
        const videos = await Video.aggregate([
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
                    from: 'series',
                    localField: 'series',
                    foreignField: '_id',
                    as: 'seriesInfo',
                },
            },
            {
                $lookup: {
                    from: 'seasons',
                    localField: 'season',
                    foreignField: '_id',
                    as: 'seasonInfo',
                },
            },
            {
                $lookup: {
                    from: 'contents',
                    localField: '_id',
                    foreignField: 'video',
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
                    }
                }
            },
            {
                $addFields: {
                    seriesInfo: {
                        $first: '$seriesInfo'
                    }
                }
            },
            {
                $addFields: {
                    seasonInfo: {
                        $first: '$seasonInfo'
                    }
                }
            },
            {
                $project: {
                    _id: 1,
                    doc: 1,
                    type: 1,
                    title: 1,
                    video: 1,
                    audio: 1,
                    episode: 1,
                    preview: 1,
                    thumbnail: 1,
                    createdAt: 1,
                    contents: "$contents",
                    seriesInfo: "$seriesInfo.title",
                    seasonInfo: "$seasonInfo.title",
                    authorInfo: {
                        _id: "$authorInfo._id",
                        name: "$authorInfo.name",
                    },
                },
            },
        ])
        if (videos.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Videos are does not exist!',
            })
        }

        return res.status(200).json({
            success: true,
            data: videos,
            pages: pages,
            current: pageNumber,
            total: totalRecords,
        })
    } catch (error) {
        next(error);
    }
}

exports.EditVideo = async (req, res, next) => {
    try {
        const video = await Video.findById(req.params.id).populate('author', '_id name').select(['-video', '-banner', '-thumbnail']);
        const categories = await Content.aggregate([
            {
                $match: { video: new mongoose.Types.ObjectId(req.params.id) }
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
        if (!video) {
            return res.status(404).json({
                success: false,
                error: 'Video does not exist!',
            })
        }

        const watchcritique = await WatchCritique.find({ video: req.params.id })
        // if(watchcritique?.length===0){
        //     return res.status(200).json({
        //         success: true,
        //         data: video,
        //         categories: categories
        //     })
        // }
        const ids = watchcritique?.map(({ watchcritique }) => watchcritique);
        const watchcritiqueitems = await Video.find({ _id: { $in: ids } }).select(['_id', 'title', 'slug'])
        const tags = await Tag.find({ video: req.params.id }).select(['keyword', 'type'])
        return res.status(200).json({
            success: true,
            tags: tags,
            data: video,
            categories: categories,
            watchcritique: watchcritiqueitems
        })
    } catch (error) {
        next(error);
    }
}

exports.UpdateVideo = async (req, res, next) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(422).json({ success: false, error: errors.array()[0].msg });
        }

        const existVideo = await Video.findById(req.params.id);
        if (!existVideo) {
            return res.status(404).json({ success: false, error: 'Video does not exist!' });
        }

        const category = req.body.category;
        const topic = req.body.topic;
        req.body.category = null;
        req.body.topic = null;
        req.body.keyword = req.body.title;
        req.body.slug = slugify(req.body.title.trim(), '-');

        const udpate = await Video.updateOne({ _id: req.params.id }, req.body, { new: true });
        if (!udpate) {
            return res.status(400).json({ success: false, msg: 'Something went wrong!' })
        }

        const critiques = req.body.watchcritiques;
        if (critiques.length > 0) {
            await WatchCritique.deleteMany({ video: req.params.id })
            critiques.forEach(async (item) => {
                await WatchCritique.create({ watchcritique: item, video: req.params.id })
            })
        }

        const englishtags = req.body.englishtags;
        if (englishtags.length > 0) {
            await Tag.deleteMany({ video: req.params.id, type: 'english' })
            englishtags.forEach(async (item) => {
                await Tag.create({ video: req.params.id, keyword: item, type: 'english' })
            })
        }

        const arabictags = req.body.arabictags;
        if (arabictags.length > 0) {
            await Tag.deleteMany({ video: req.params.id, type: 'arabic' })
            arabictags.forEach(async (item) => {
                await Tag.create({ video: req.params.id, keyword: item, type: 'arabic' })
            })
        }

        const categories = category.concat(topic)
        const isDeleted = await Content.deleteMany({ video: req.params.id });
        if (!isDeleted) {
            return res.status(400).json({ success: false, msg: 'Something went wrong, when updating category!' })
        }

        for (let x of categories) {
            await Content.create({ category: x, video: req.params.id });
        }

        setTimeout(() => {
            GetContentFromAssistent(req.params.id)
        }, 10000)
        return res.status(200).json({ success: true, data: 'Video updated!' });
    } catch (error) {
        next(error);
    }
}

exports.AddAsset = async (req, res, next) => {
    try {
        if (req.files !== null) {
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

            const file = Object.keys(req.files)
            const file_extension = path.extname(req.files[file].name);
            const checkFileTypes = ['.png', '.jpeg', '.jpg', '.pdf', '.doc', '.docx', '.mp4', '.mp3', '.webm'];
            if (!checkFileTypes.includes(file_extension)) {
                return res.status(422).json({ success: false, error: 'Invalid file format!' })
            }
            const name = new Date().getTime() + path.extname(req.files[file].name);

            if (file[0] === 'video') {
                const file = req.files.video;
                const uploadPath = path.join(__dirname, `${name}`);
                file.mv(uploadPath, async function (err) {
                    if (err) {
                        return next(err);
                    }

                    try {
                        await uploadVideoFile(name, req.params.id, next, 'video');
                        fs.unlink(uploadPath, function (err) {
                            if (err) {
                                return next(err);
                            }
                        });
                        return res.status(200).json({ success: true, msg: 'Video saved!' })
                    } catch (err) {
                        return next(err)
                    }
                });
            }

            if (file[0] === 'preview') {
                const file = req.files.preview;
                const uploadPath = path.join(__dirname, `${name}`);
                file.mv(uploadPath, async function (err) {
                    if (err) {
                        return next(err);
                    }

                    try {
                        await uploadPreviewVideoFile(name, req.params.id, next);
                        fs.unlink(uploadPath, function (err) {
                            if (err) {
                                return next(err);
                            }
                        });
                        return res.status(200).json({ success: true, msg: 'Preview saved!' })
                    } catch (err) {
                        return next(err)
                    }
                });
            }

            if (file[0] === 'audio') {
                const file = req.files.audio;
                const uploadPath = path.join(__dirname, `${name}`);
                file.mv(uploadPath, async function (err) {
                    if (err) {
                        return next(err);
                    } else {
                        try {
                            await uploadAudioFile(name, req.params.id, next);
                            fs.unlink(uploadPath, function (err) {
                                if (err) {
                                    return next(err);
                                }
                                return res.status(200).json({ success: true, msg: 'Audio saved!' });
                            });
                        } catch (err) {
                            return next(err)
                        }
                    }
                });
            }

            if (file[0] === 'docs') {
                const file = req.files.docs;
                const uploadPath = path.join(__dirname, `${name}`);
                file.mv(uploadPath, async function (err) {
                    if (err) {
                        return next(err);
                    }

                    try {
                        await uploadDocFile(name, req.params.id, next);
                        fs.unlink(uploadPath, function (err) {
                            if (err) {
                                return next(err);
                            }
                        });
                        return res.status(200).json({ success: true, msg: 'Doc saved!' })
                    } catch (err) {
                        return next(err);
                    }
                })
            }

            if (file[0] === 'banner') {
                const file = req.files.banner;
                const uploadPath = path.join(__dirname, `${name}`);
                file.mv(uploadPath, async function (err) {
                    if (err) {
                        return next(err);
                    }

                    try {
                        await uploadImageFile(name, req.params.id, next, 'banner');
                        fs.unlink(uploadPath, function (err) {
                            if (err) {
                                return next(err);
                            }
                        });
                        return res.status(200).json({ success: true, msg: 'Banner saved!' })
                    } catch (err) {
                        return next(err)
                    }
                })
            }

            if (file[0] === 'thumbnail') {
                const file = req.files.thumbnail;
                const uploadPath = path.join(__dirname, `${name}`);
                file.mv(uploadPath, async function (err) {
                    if (err) {
                        return next(err);
                    }

                    try {
                        await uploadImageFile(name, req.params.id, next, 'thumbnail');
                        fs.unlink(uploadPath, function (err) {
                            if (err) {
                                return next(err);
                            }
                        });
                        return res.status(200).json({ success: true, msg: 'Thumbnail saved!' })
                    } catch (err) {
                        return next(err)
                    }
                })
            }
        } else {
            return res.status(422).json({ success: false, error: 'Please select any file!' })
        }
    } catch (error) {
        next(error);
    }
}

const uploadVideoFile = async (file, id, next, type) => {
    try {
        const filePath = path.join(__dirname, `${file}`);
        const bucketName = process.env.GOOGLE_VIDEO_BUCKET
        const options = {
            destination: `${file}`,
            preconditionOpts: { ifGenerationMatch: 0 },
        };
        await storage.bucket(bucketName).upload(filePath, options);
        const duration = await getVideoDurationInSeconds(filePath)
        const updated = await Video.findByIdAndUpdate(id, { $set: { video: file, duration: duration, type: type } }, { new: true });
        return updated;
    } catch (err) {
        next(err)
    }
}

const uploadPreviewVideoFile = async (file, id, next) => {
    try {
        const filePath = path.join(__dirname, `${file}`);
        const bucketName = process.env.GOOGLE_IMAGES_BUCKET
        const options = {
            destination: `${file}`,
            preconditionOpts: { ifGenerationMatch: 0 },
        };
        await storage.bucket(bucketName).upload(filePath, options);
        const updated = await Video.findByIdAndUpdate(id, { $set: { preview: `${process.env.GOOGLE_IMAGE_URL}${file}` } }, { new: true });
        return updated;
    } catch (err) {
        next(err)
    }
}

const uploadAudioFile = async (file, id, next) => {
    try {
        const filePath = path.join(__dirname, `${file}`);
        const bucketName = process.env.GOOGLE_VIDEO_BUCKET
        const options = {
            destination: `${file}`,
            preconditionOpts: { ifGenerationMatch: 0 },
        };
        await storage.bucket(bucketName).upload(filePath, options);
        const duration = await getVideoDurationInSeconds(filePath)

        const updated = await Video.findByIdAndUpdate(id, { $set: { audio: file, type: 'audio', duration: duration } }, { new: true });
        return updated;
    } catch (err) {
        next(err)
    }
}

const uploadDocFile = async (file, id, next) => {
    try {
        const filePath = path.join(__dirname, `${file}`);
        const bucketName = process.env.GOOGLE_VIDEO_BUCKET
        const options = {
            destination: `${file}`,
            preconditionOpts: { ifGenerationMatch: 0 },
        };
        await storage.bucket(bucketName).upload(filePath, options);

        const updated = await Video.findByIdAndUpdate(id, { $set: { docs: file, type: 'doc' } }, { new: true })
        return updated;
    } catch (err) {
        next(err)
    }
}

const uploadImageFile = async (file, id, next, type) => {
    try {
        const filePath = path.join(__dirname, `${file}`);
        const bucketName = process.env.GOOGLE_IMAGES_BUCKET
        const options = {
            destination: `${file}`,
            preconditionOpts: { ifGenerationMatch: 0 },
        };
        await storage.bucket(bucketName).upload(filePath, options);
        if (type === 'banner') {
            const updated = await Video.findByIdAndUpdate(id, { $set: { banner: `${process.env.GOOGLE_IMAGE_URL}${file}` } }, { new: true });
            return updated;
        }
        if (type === 'thumbnail') {
            const updated = await Video.findByIdAndUpdate(id, { $set: { thumbnail: `${process.env.GOOGLE_IMAGE_URL}${file}` } }, { new: true })
            return updated;
        }
    } catch (err) {
        next(err)
    }
}

exports.VideoAssetList = async (req, res, next) => {
    try {
        const video = await Video.findById(req.params.id).select(['thumbnail', 'banner', 'video', 'preview', 'audio', 'docs', 'type']);
        if (!video) {
            return res.status(404).json({
                success: false,
                error: 'Video does not exist!',
            })
        }

        return res.status(200).json({ success: true, data: video })
    } catch (error) {
        next(error);
    }
}

exports.DeleteVideo = async (req, res, next) => {
    try {
        const video = await Video.findById(req.params.id);
        if (video.thumbnail !== null) {
            const bucketName = process.env.GOOGLE_IMAGES_BUCKET;
            const thumbnail = video.thumbnail.substring(video.thumbnail.lastIndexOf('/') + 1)
            await storage.bucket(bucketName).file(thumbnail).delete();
        }

        if (video.banner !== null) {
            const banner = video.banner.substring(video.banner.lastIndexOf('/') + 1)
            const bucketName = process.env.GOOGLE_IMAGES_BUCKET;
            await storage.bucket(bucketName).file(banner).delete();
        }

        if (video.preview !== null) {
            const bucketName = process.env.GOOGLE_IMAGES_BUCKET;
            const preview = video.preview.substring(video.preview.lastIndexOf('/') + 1)
            await storage.bucket(bucketName).file(preview).delete();
        }

        if (video.video !== null) {
            const bucketName = process.env.GOOGLE_VIDEO_BUCKET;
            await storage.bucket(bucketName).file(video.video).delete();
        }

        if (video.audio !== null) {
            const bucketName = process.env.GOOGLE_VIDEO_BUCKET;
            await storage.bucket(bucketName).file(video.audio).delete();
        }

        if (video.docs !== null) {
            const bucketName = process.env.GOOGLE_VIDEO_BUCKET;
            await storage.bucket(bucketName).file(video.docs).delete();
        }

        if (!video) {
            return res.status(404).json({
                success: false,
                error: 'Video does not exist!',
            })
        }

        await Content.deleteMany({ video: req.params.id })
        await WatchItem.deleteMany({ video: req.params.id })
        await WatchLater.deleteMany({ video: req.params.id })
        await WatchAgain.deleteMany({ video: req.params.id })
        await WatchHistory.deleteMany({ video: req.params.id })
        await WatchCritique.deleteMany({ video: req.params.id })
        await Tag.deleteMany({ video: req.params.id })
        await Video.findByIdAndDelete(req.params.id);

        return res.status(200).json({ success: true, msg: 'Video Deleted!' })
    } catch (error) {
        next(error);
    }
}
///episode code

exports.AddEpisode = async (req, res, next) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(422).json({ success: false, error: errors.array()[0].msg });
        }

        const exist = await Video.find({ season: req.body.season, series: req.body.series }).sort({ createdAt: -1 }).limit(1);
        if (!exist[0]) {
            req.body.episode = 1;
        } else {
            req.body.episode = exist[0].episode + 1;
        }

        const series = await Series.findById(req.body.series);
        req.body.type = 'series';
        req.body.topic = series.topic;
        req.body.author = series.author;
        req.body.keyword = req.body.title;
        req.body.category = series.category;
        req.body.slug = slugify(req.body.title.trim(), '-');
        const video = await Video.create(req.body);
        if (!video) {
            return res.status(400).json({ success: false, msg: 'Something went wrong!' })
        }
        const critiques = req.body.watchcritiques;
        if (critiques.length > 0) {
            critiques.forEach(async (item) => {
                await WatchCritique.create({ watchcritique: item, video: video._id })
            })
        }

        const englishtags = req.body.englishtags;
        if (englishtags.length > 0) {
            englishtags.forEach(async (item) => {
                await Tag.create({ video: video._id, keyword: item, type: 'english' })
            })
        }

        const arabictags = req.body.arabictags;
        if (arabictags.length > 0) {
            arabictags.forEach(async (item) => {
                await Tag.create({ video: video._id, keyword: item, type: 'arabic' })
            })
        }

        setTimeout(() => {
            GetContentFromAssistent(video._id)
        }, 10000)
        return res.status(200).json({ success: true, data: 'Episode saved!' });
    } catch (error) {
        next(error);
    }
}

exports.EpisodeList = async (req, res, next) => {
    try {
        const episods = await Video.find({ season: req.params.id }).populate('season', '_id title').populate('series', '_id title').populate('author', 'firstname lastname').sort({ createdAt: -1 });
        if (episods.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Episods are does not exist!',
            })
        }

        return res.status(200).json({ success: true, data: episods })
    } catch (error) {
        next(error);
    }
}

exports.EditEpisode = async (req, res, next) => {
    try {
        const episode = await Video.findById(req.params.id)
        if (!episode) {
            return res.status(404).json({
                success: false,
                error: 'Episode does not exist!',
            })
        }
        const watchcritique = await WatchCritique.find({ video: req.params.id })
        const ids = watchcritique?.map(({ watchcritique }) => watchcritique);
        const watchcritiqueitems = await Video.find({ _id: { $in: ids } }).select(['_id', 'title', 'slug'])

        const tags = await Tag.find({ video: req.params.id }).select(['keyword', 'type'])

        return res.status(200).json({ success: true, data: episode, watchcritique: watchcritiqueitems, tags: tags })
    } catch (error) {
        next(error);
    }
}

exports.UpdateEpisode = async (req, res, next) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(422).json({ success: false, error: errors.array()[0].msg });
        }

        const episode = await Video.findByIdAndUpdate(req.params.id);
        if (!episode) {
            return res.status(404).json({ success: false, error: 'Episode does not exist!' });
        }

        req.body.keyword = req.body.title;
        req.body.slug = slugify(req.body.title.trim(), '-');
        const updated = await Video.findByIdAndUpdate(req.params.id, req.body, { new: true });
        if (!updated) {
            return res.status(400).json({ success: false, msg: 'Something went wrong!' })
        }
        const critiques = req.body.watchcritiques;
        if (critiques.length > 0) {
            await WatchCritique.deleteMany({ video: req.params.id })
            critiques.forEach(async (item) => {
                await WatchCritique.create({ watchcritique: item, video: req.params.id })
            })
        }

        const englishtags = req.body.englishtags;
        if (englishtags.length > 0) {
            await Tag.deleteMany({ video: req.params.id, type: 'english' })
            englishtags.forEach(async (item) => {
                await Tag.create({ video: req.params.id, keyword: item, type: 'english' })
            })
        }

        const arabictags = req.body.arabictags;
        if (arabictags.length > 0) {
            await Tag.deleteMany({ video: req.params.id, type: 'arabic' })
            arabictags.forEach(async (item) => {
                await Tag.create({ video: req.params.id, keyword: item, type: 'arabic' })
            })
        }

        setTimeout(() => {
            GetContentFromAssistent(req.params.id)
        }, 10000)
        return res.status(200).json({ success: true, data: 'Episode updated!' });
    } catch (error) {
        next(error);
    }
}

exports.DeleteEpisode = async (req, res, next) => {
    try {
        const video = await Video.findById(req.params.id);
        if (video.thumbnail !== null && video.thumbnail !== "") {
            const bucketName = process.env.GOOGLE_IMAGES_BUCKET;
            const thumbnail = video.thumbnail.substring(video.thumbnail.lastIndexOf('/') + 1)
            await storage.bucket(bucketName).file(thumbnail).delete();
        }

        if (video.banner !== null && video.banner !== "") {
            const banner = video.banner.substring(video.banner.lastIndexOf('/') + 1)
            const bucketName = process.env.GOOGLE_IMAGES_BUCKET;
            await storage.bucket(bucketName).file(banner).delete();
        }

        if (video.preview !== null && video.preview !== "") {
            const bucketName = process.env.GOOGLE_IMAGES_BUCKET;
            const preview = video.preview.substring(video.preview.lastIndexOf('/') + 1)
            await storage.bucket(bucketName).file(preview).delete();
        }

        if (video.video !== null && video.video !== "") {
            const bucketName = process.env.GOOGLE_VIDEO_BUCKET;
            await storage.bucket(bucketName).file(video.video).delete();
        }

        if (!video) {
            return res.status(404).json({
                success: false,
                error: 'Video does not exist!',
            })
        }
        await WatchCritique.deleteMany({ video: req.params.id })
        await Tag.deleteMany({ video: req.params.id })
        await Video.findByIdAndDelete(req.params.id);

        return res.status(200).json({ success: true, msg: 'Video Deleted!' })
    } catch (error) {
        next(error);
    }
}

exports.AddEpisodeAsset = async (req, res, next) => {
    try {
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

            const file = Object.keys(req.files)
            const type = req.files[file].mimetype.split('/')[0];
            const file_extension = path.extname(req.files[file].name);
            const checkFileTypes = ['.png', '.jpeg', '.jpg', '.pdf', '.doc', '.docx', '.mp4', '.webm', '.mp3'];
            if (!checkFileTypes.includes(file_extension)) {
                return res.status(422).json({ success: false, error: 'Invalid file format!' })
            }
            const name = new Date().getTime() + path.extname(req.files[file].name);
            if (file[0] === 'banner') {
                const file = req.files.banner;
                const uploadPath = path.join(__dirname, `${name}`);
                file.mv(uploadPath, async function (err) {
                    if (err) {
                        return next(err);
                    }

                    try {
                        await uploadImageFile(name, req.params.id, next, 'banner');
                        fs.unlink(uploadPath, function (err) {
                            if (err) {
                                return next(err);
                            }
                        });
                        return res.status(200).json({ success: true, msg: 'Banner saved!' })
                    } catch (err) {
                        return next(err)
                    }
                });
            }

            if (file[0] === 'thumbnail') {
                const file = req.files.thumbnail;
                const uploadPath = path.join(__dirname, `${name}`);
                file.mv(uploadPath, async function (err) {
                    if (err) {
                        return next(err);
                    }

                    try {
                        await uploadImageFile(name, req.params.id, next, 'thumbnail');
                        fs.unlink(uploadPath, function (err) {
                            if (err) {
                                return next(err);
                            }
                        });
                        return res.status(200).json({ success: true, msg: 'Thumbnail saved!' })
                    } catch (err) {
                        return next(err);
                    }
                });
            }

            if (file[0] === 'video') {
                const file = req.files.video;
                const uploadPath = path.join(__dirname, `${name}`);
                file.mv(uploadPath, async function (err) {
                    if (err) {
                        return next(err);
                    }

                    try {
                        await uploadVideoFile(name, req.params.id, next, 'series');
                        fs.unlink(uploadPath, function (err) {
                            if (err) {
                                return next(err);
                            }
                        });
                        return res.status(200).json({ success: true, msg: 'Video saved!' })
                    } catch (err) {
                        return next(err)
                    }
                })
            }

            if (file[0] === 'preview') {
                const file = req.files.preview;
                const uploadPath = path.join(__dirname, `${name}`);
                file.mv(uploadPath, async function (err) {
                    if (err) {
                        return next(err);
                    }

                    try {
                        await uploadPreviewVideoFile(name, req.params.id, next);
                        fs.unlink(uploadPath, function (err) {
                            if (err) {
                                return next(err);
                            }
                        });
                        return res.status(200).json({ success: true, msg: 'Preview saved!' })
                    } catch (err) {
                        return next(err)
                    }
                })
            }

        } else {
            return res.status(422).json({ success: false, error: 'Please select any file!' })
        }
    } catch (error) {
        next(error);
    }
}

exports.DeleteFile = async (req, res, next) => {
    try {
        if (req.body.type === 'video') {
            const video = await Video.findById(req.body.id);
            if (!video) {
                return res.status(404).json({
                    success: false,
                    error: 'Please select any file!'
                })
            }
            const fileType = req.body.file
            const deleteOptions = { ifGenerationMatch: 0 };
            if (fileType === 'video') {
                const bucketName = process.env.GOOGLE_VIDEO_BUCKET;
                await storage.bucket(bucketName).file(video.video).delete();
                await Video.findByIdAndUpdate(req.body.id, { video: null }, { new: true });
            } else if (fileType === 'audio') {
                const bucketName = process.env.GOOGLE_VIDEO_BUCKET;
                await storage.bucket(bucketName).file(video.audio).delete();
                await Video.findByIdAndUpdate(req.body.id, { audio: null }, { new: true });
            } else if (fileType === 'docs') {
                const bucketName = process.env.GOOGLE_VIDEO_BUCKET;
                await storage.bucket(bucketName).file(video.docs).delete();
                await Video.findByIdAndUpdate(req.body.id, { docs: null }, { new: true });
            } else if (fileType === 'banner') {
                const bucketName = process.env.GOOGLE_IMAGES_BUCKET;
                const videoFile = video[fileType].substring(video[fileType].lastIndexOf('/') + 1)
                try {
                    await storage.bucket(bucketName).file(videoFile).delete();
                } catch (err) {
                    next(err)
                }
                await Video.findByIdAndUpdate(req.body.id, { banner: null }, { new: true });
            } else if (fileType === 'thumbnail') {
                const bucketName = process.env.GOOGLE_IMAGES_BUCKET;
                const videoFile = video[fileType].substring(video[fileType].lastIndexOf('/') + 1)
                console.log(videoFile)
                await storage.bucket(bucketName).file(videoFile).delete();
                await Video.findByIdAndUpdate(req.body.id, { thumbnail: null }, { new: true });
            } else if (fileType === 'preview') {
                const bucketName = process.env.GOOGLE_IMAGES_BUCKET;
                const videoFile = video[fileType].substring(video[fileType].lastIndexOf('/') + 1)
                await storage.bucket(bucketName).file(videoFile).delete();
                await Video.findByIdAndUpdate(req.body.id, { preview: null }, { new: true });
            }
            return res.status(200).json({ success: true, msg: 'File deleted!' })
        }
    } catch (error) {
        next(error)
    }
}

exports.GetVideoUrl = async (req, res, next) => {
    try {
        const video = await Video.findById(req.params.id);
        if (!video) {
            return res.status(404).json({
                success: false,
                error: 'Video does not exist!'
            })
        }

        const bucketName = process.env.GOOGLE_VIDEO_BUCKET;
        const options = {
            action: 'read',
            expires: Date.now() + 15 * 60 * 1000,
        };
        const [url] = await storage.bucket(bucketName).file(video.video).getSignedUrl(options);
        return res.status(200).json({ success: true, data: url })

    } catch (error) {
        next(err)
    }
}

exports.GetAudioUrl = async (req, res, next) => {
    try {
        const video = await Video.findById(req.params.id);
        if (!video) {
            return res.status(404).json({
                success: false,
                error: 'Video does not exist!'
            })
        }

        const bucketName = process.env.GOOGLE_VIDEO_BUCKET;
        const options = {
            action: 'read',
            expires: Date.now() + 15 * 60 * 1000,
        };
        const [url] = await storage.bucket(bucketName).file(video.audio).getSignedUrl(options);
        return res.status(200).json({ success: true, data: url })

    } catch (error) {
        next(err)
    }
}

exports.GetDocsUrl = async (req, res, next) => {
    try {
        const video = await Video.findById(req.params.id);
        if (!video) {
            return res.status(404).json({
                success: false,
                error: 'Video does not exist!'
            })
        }

        const bucketName = process.env.GOOGLE_VIDEO_BUCKET;
        const options = {
            action: 'read',
            expires: Date.now() + 15 * 60 * 1000,
        };
        const [url] = await storage.bucket(bucketName).file(video.docs).getSignedUrl(options);
        return res.status(200).json({ success: true, data: url })

    } catch (error) {
        next(err)
    }
}

exports.SearchEpisode = async (req, res, next) => {
    try {
        const videos = await Video.find({
            type: 'series',
            $or: [
                { keyword: { $regex: req.query.text.toLowerCase() } }
            ]
        }).select(['title', 'slug', '_id', 'type']);

        return res.status(200).json({
            success: true,
            data: videos
        })
    } catch (err) {
        return next(err)
    }
}

exports.SearchVideos = async (req, res, next) => {
    try {
        const videos = await Video.find({
            type: 'video',
            $or: [
                { keyword: { $regex: req.query.text.toLowerCase() } }
            ]
        }).select(['title', 'slug', '_id', 'type']);

        return res.status(200).json({
            success: true,
            data: videos
        })
    } catch (err) {
        return next(err)
    }
}

// const GetContentFromAssistent = async (id) => {
//     try {
//         console.log(`Start processing for this ID: ${id}`)
//         const tags = await Tag.find({ video: id, isLive: false });
//         console.log('tags', tags)
//         for (let x in tags) {
//             const item = tags[x];
//             const isFile = await Quaran.findOne({ type: item.type });
//             const thread = await openai.beta.threads.create();
//             await openai.beta.threads.messages.create(thread.id, { role: "user", content: item?.keyword });
//             const run = await openai.beta.threads.runs.create(thread.id, { assistant_id: isFile.assistant });
//             const runStatus = await openai.beta.threads.runs.retrieve(thread.id, run.id);
//             const retrieveRun = async () => {
//                 let keepRetrievingRun;
//                 while (runStatus.status !== "completed") {
//                     console.log(runStatus.status)
//                     keepRetrievingRun = await openai.beta.threads.runs.retrieve(thread.id, run.id);
//                     if (keepRetrievingRun.status === "completed") {
//                         const messages = await openai.beta.threads.messages.list(thread.id);
//                         await Tag.findByIdAndUpdate(item?._id, {
//                             isLive: true,
//                             description: messages?.data[0]?.content[0]?.text?.value
//                         }, { new: true });
//                         console.log('Done Process!')
//                         break;
//                     }
//                 }
//             };
//             retrieveRun();
//         }

//     } catch (err) {
//         console.log(err)
//     }
// }


// exports.QuaranResearch = async (req, res, next) => {
//     try {
//         const isFile = await Quaran.findOne({ type: 'english' });
//         const thread = await openai.beta.threads.create();
//         await openai.beta.threads.messages.create(thread.id, { role: "user", content: req.body.input });
//         const run = await openai.beta.threads.runs.create(thread.id, { assistant_id: isFile.assistant });
//         const runStatus = await openai.beta.threads.runs.retrieve(thread.id, run.id);
//         const retrieveRun = async () => {
//             let keepRetrievingRun;
//             while (runStatus.status !== "completed") {
//                 keepRetrievingRun = await openai.beta.threads.runs.retrieve(thread.id, run.id);
//                 if (keepRetrievingRun.status === "completed") {
//                     const messages = await openai.beta.threads.messages.list(thread.id);
//                     return res.status(200).json({
//                         success: true,
//                         data: messages?.data[0]?.content[0]?.text?.value
//                     })
//                     break;
//                 }
//             }
//         };
//         retrieveRun();

//     } catch (err) {
//         return next(err)
//     }
// }

const GetContentFromAssistent = async (id, next) => {
    try {
        const tags = await Tag.find({ video: id, isLive: false });
        for (let x in tags) {
            const item = tags[x];
            if (item.type === 'english') {
                let pdfPath = path.join(__dirname, 'quran-in-english.pdf');
                const searchTerm = item?.keyword;
                const results = await extractTextFromPDF(pdfPath, searchTerm)
                await Tag.findByIdAndUpdate(item?._id, {
                    isLive: true,
                    description: JSON.stringify(results)
                }, { new: true });
            }
            if (item.type === 'arabic') {
                const searchTerm = item?.keyword
                let filePath = path.join(__dirname, 'quran-uthmani.txt');
                const content = await searchFromTextFileArabic(filePath, searchTerm)
                await Tag.findByIdAndUpdate(item?._id, {
                    isLive: true,
                    description: content
                }, { new: true });
            }
        }
        return true;
    } catch (err) {
        console.log(err)
    }
}

async function extractTextFromPDF(pdfPath, searchTerm) {
    try {
        const dataBuffer = fs.readFileSync(pdfPath);
        const pdf = await PDFParser(dataBuffer);
        const paragraphs = pdf.text.split(/\n\s*\n/);
        let searchResults = [];
        let currentHeadingNumber = '';
        for (const paragraph of paragraphs) {
            const headingNumber = extractHeadingNumber(paragraph);
            const line = extractLineContainingTerm(paragraph, searchTerm);
            if (headingNumber !== '') {
                currentHeadingNumber = headingNumber;
            }
            if (line) {
                searchResults.push(`Chapter: ${currentHeadingNumber}\n ${line}` + '\n\n');
            }
        }

        return searchResults;
    } catch (error) {
        console.error('Error extracting text from PDF:', error);
        return [];
    }
}

function extractHeadingNumber(paragraph) {
    const headingNumber = paragraph.match(/^\d+/);
    return headingNumber ? headingNumber[0] : '';
}

function extractLineContainingTerm(paragraph, searchTerm) {
    const lines = paragraph.split('\n').map(line => line.trim());
    for (const line of lines) {
        if (line.toLowerCase().includes(searchTerm.toLowerCase())) {
            return line;
        }
    }
    return null;
}

const searchFromTextFileArabic = async (filePath, searchTerm) => {
    try {
        const text = fs.readFileSync(filePath, 'utf8');
        const lines = text.split('\n');
        let sentence = '';
        for (const line of lines) {
            sentence += line.trim() + '\n';
            if (line.toLowerCase().includes(searchTerm.toLowerCase())) {
                return line.trim();
            }
        }
        return null;
    } catch (error) {
        return error;
    }
}








