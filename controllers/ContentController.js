const fs = require("fs")
const path = require('path')
const sharp = require('sharp')
const storage = require('../utils/google')
const HContent = require('../models/HContent')

exports.HomeVideos = async (req, res, next) => {
    try {
        if (req.files !== null) {
            if (req.files.thumbnail) {
                const data = await sharp(req.files.thumbnail.data).metadata();
                if (data.width > 300 || data.width < 300) {
                    return res.status(400).json({ success: false, error: 'Thumbnail image dimentions should be 150px*500px !' });
                }

                if (data.height > 600 || data.height < 600) {
                    return res.status(400).json({ success: false, error: 'Thumbnail image dimentions should be 150px*500px !' });
                }
            }
            if (req.files.thumbnail) {
                const file_extension = path.extname(req.files.thumbnail.name);
                const checkFileTypes = ['.png', '.jpeg', '.jpg'];
                if (!checkFileTypes.includes(file_extension)) {
                    return res.status(422).json({ success: false, error: 'Invalid file format!' })
                }

                const bucketName = process.env.GOOGLE_IMAGES_BUCKET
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

            if (req.files.video) {
                const file_extension = path.extname(req.files.video.name);
                const checkFileTypes = ['.mp4', '.mp3', '.webm'];
                if (!checkFileTypes.includes(file_extension)) {
                    return res.status(422).json({ success: false, error: 'Invalid file format!' })
                }

                const bucketName = process.env.GOOGLE_IMAGES_BUCKET
                const file = req.files.video;
                const name = new Date().getTime() + path.extname(req.files.video.name);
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

                req.body.video = `${process.env.GOOGLE_IMAGE_URL}${name}`;
            }

            const created = await HContent.create(req.body);
            if (!created) {
                return res.status(503).json({ success: false, error: 'Someting went wrong!' })
            }

            return res.status(200).json({ success: true, msg: 'Content saved!' })
        } else {
            return res.status(422).json({ success: false, error: 'Please select files!' })
        }
    } catch (err) {
        console.log(err)
        next(err)
    }
}

exports.HomeVideosList = async (req, res, next) => {
    try {
        const videos = await HContent.find().sort({ _id: -1 });
        return res.status(200).json({ success: true, data: videos })
    } catch (err) {
        next(err)
    }
}

exports.DeleteHomeVideos = async (req, res, next) => {
    try {
        await HContent.deleteOne({ _id: req.params.id });
        return res.status(200).json({ success: true, msg: 'Video delted!' })
    } catch (err) {
        next(err)
    }
}