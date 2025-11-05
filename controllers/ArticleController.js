const fs = require('fs')
const path = require('path')
const sharp = require('sharp')
const slugify = require('slugify')
const storage = require('../utils/google')
const Article = require("../models/Article")
const { validationResult } = require('express-validator')

exports.AddArticle = async (req, res, next) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(422).json({ success: false, error: errors.array()[0].msg });
        }

        if (req.files !== null) {
            if (!req.files.banner || !req.files.thumbnail) {
                return res.status(422).json({ success: false, error: 'Banner & Thumbnail should be selected!' })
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

            req.body.slug = slugify(req.body.title.trim(), '-');
            req.body.keyword = req.body.title;
            const article = await Article.create(req.body);
            if (!article) {
                return res.status(400).json({ success: false, msg: 'Something went wrong!' })
            }
            return res.status(200).json({ success: true, data: 'Blog saved!' });
        }
        return res.status(422).json({ success: false, error: 'Please select banner & thumbnail file!' })
    } catch (error) {
        console.log(error)
        next(error)
    }
}

exports.ArticleList = async (req, res, next) => {
    try {
        const perPage = 10;
        const totalRecords = await Article.count();
        const pages = Math.ceil(totalRecords / perPage);
        const pageNumber = (req.query.page === null) ? 1 : req.query.page;
        const startFrom = (pageNumber - 1) * perPage;
        const articles = await Article.find().populate('category', 'name').populate('author', 'name').select(['-description', '-banner']).sort({ createdAt: -1 }).skip(startFrom).limit(perPage);
        if (!articles?.length) {
            return res.status(404).json({
                success: false,
                error: 'Blogs does not exist!'
            })
        }

        return res.status(200).json({
            success: true,
            data: articles,
            pages: pages,
            current: pageNumber,
            total: totalRecords,
        })
    } catch (error) {
        next(error)
    }
}

exports.EditArticle = async (req, res, next) => {
    try {
        const article = await Article.findById(req.params.id).populate('author', '_id name');
        if (!article) {
            return res.status(404).json({
                success: false,
                error: 'Blog does not exist!'
            })
        }

        return res.status(200).json({
            success: true,
            data: article
        })
    } catch (error) {
        console.log(error)
        next(error)
    }
}

exports.UpdateArticle = async (req, res, next) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(422).json({ success: false, error: errors.array()[0].msg });
        }

        if (req.files !== null) {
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
                const article = await Article.findById(req.params.id);
                if (article.banner !== null && article.image !== undefined) {
                    const banner = article.banner.substring(article.banner.lastIndexOf('/') + 1)
                    await storage.bucket(bucketName).file(banner).delete();
                }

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
                const article = await Article.findById(req.params.id);
                if (article.thumbnail !== null && article.thumbnail !== undefined) {
                    const thumbnail = article.thumbnail.substring(article.thumbnail.lastIndexOf('/') + 1)
                    await storage.bucket(bucketName).file(thumbnail).delete();
                }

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

            req.body.keyword = req.body.title;
            req.body.slug = slugify(req.body.title.trim(), '-');
            const article = await Article.findByIdAndUpdate(req.params.id, req.body, { new: true });
            if (!article) {
                return res.status(400).json({ success: false, msg: 'Something went wrong!' })
            }
            return res.status(200).json({ success: true, data: 'Blog updated!' });
        }

        req.body.slug = slugify(req.body.title.trim(), '-');
        const article = await Article.findByIdAndUpdate(req.params.id, req.body, { new: true });
        if (!article) {
            return res.status(400).json({ success: false, msg: 'Something went wrong!' })
        }
        return res.status(200).json({ success: true, data: 'Blog updated!' });
    } catch (error) {
        next(error)
    }
}

exports.DeleteArticle = async (req, res, next) => {
    try {
        const article = await Article.findById(req.params.id);
        if (!article) {
            return res.status(404).json({
                success: false,
                error: 'Blog does not exist!'
            })
        }

        const bucketName = process.env.GOOGLE_IMAGES_BUCKET;
        if (article.thumbnail !== null && article.thumbnail !== undefined && article.thumbnail !== "") {
            const file = article.thumbnail.substring(article.thumbnail.lastIndexOf('/') + 1)
            await storage.bucket(bucketName).file(file).delete();
        }

        if (article.banner !== null && article.banner !== undefined && article.banner !== "") {
            const file = article.banner.substring(article.banner.lastIndexOf('/') + 1)
            await storage.bucket(bucketName).file(file).delete();
        }

        await Article.findByIdAndDelete(req.params.id);

        return res.status(200).json({
            success: true,
            msg: 'Blog Deleted!'
        })
    } catch (error) {
        next(error)
    }
}