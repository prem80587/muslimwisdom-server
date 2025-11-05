const fs = require('fs')
const path = require('path')
const sharp = require('sharp')
const slugify = require('slugify')
const Video = require('../models/Video')
const Series = require('../models/Series')
const storage = require('../utils/google')
const Author = require('../models/Author')
const Content = require('../models/Content')
const Article = require('../models/Article')
const Category = require('../models/Category')
const { validationResult } = require('express-validator')

exports.AddCategory = async (req, res, next) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(422).json({ success: false, error: errors.array()[0].msg });
        }

        if (req.files) {
            const data = await sharp(req.files.image.data).metadata();
            if (data.width > 1400 || data.width < 1400) {
                return res.status(400).json({ success: false, error: 'Banner image dimentions should be 1400px*300px !' });
            }

            if (data.height > 300 || data.height < 300) {
                return res.status(400).json({ success: false, error: 'Banner image dimentions should be 1400px*300px !' });
            }

            const file = req.files.image;
            const bucketName = process.env.GOOGLE_IMAGES_BUCKET;
            const name = new Date().getTime() + path.extname(req.files.image.name);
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
                    fs.unlink(uploadPath, function (err) {
                        if (err) {
                            return next(err);
                        }
                    });
                    req.body.image = `${process.env.GOOGLE_IMAGE_URL}${name}`;
                    req.body.keyword = req.body.name;
                    req.body.slug = slugify(req.body.name, '-');
                    req.body.category = req.body.category === '' ? null : req.body.category;
                    const category = await Category.create(req.body);
                    if (!category) {
                        return res.status(400).json({ success: false, msg: 'Something went wrong!' })
                    }
        
                    return res.status(200).json({ success: true, msg: 'Category saved!' })
                }catch(err){
                    return next(err)
                }
            });

        }else{
            req.body.keyword = req.body.name;
            req.body.slug = slugify(req.body.name.trim(), '-');
            req.body.category = req.body.category === '' ? null : req.body.category;
            const category = await Category.create(req.body);
            if (!category) {
                return res.status(400).json({ success: false, msg: 'Something went wrong!' })
            }
    
            return res.status(200).json({ success: true, msg: 'Category saved!' })
        }
    } catch (error) {
        return next(error)
    }
}

exports.ListCategory = async (req, res, next) => {
    try {
        const categories = await Category.find().populate('category', 'name _id').populate('author', 'name').sort({ createdAt: -1 })
        if (categories.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Category does not exist!',
            })
        }

        return res.status(200).json({
            success: true,
            data: categories,
        })
    } catch (error) {
        next(error);
    }
}

exports.DropdownCategory = async (req, res, next) => {
    try {
        const categories = await Category.aggregate([
            {
                $match: { type: { $in: ['series', 'videos'] } }
            },
            { $sort: { createdAt: -1 } },
            {
                $lookup: {
                    from: 'categories',
                    localField: 'category',
                    foreignField: '_id',
                    as: 'catName'
                }
            },
            {
                $addFields: {
                    catName: {
                        $first: '$catName'
                    },
                }
            },
            {
                $project: {
                    _id: 1,
                    name: 1,
                    keyword: 1,
                    catName: '$catName.name',
                }
            }
        ])
        if (categories.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Category does not exist!',
            })
        }

        return res.status(200).json({
            success: true,
            data: categories,
        })
    } catch (error) {
        next(error);
    }
}
exports.DropdownTopicCategory = async (req, res, next) => {
    try {
        const categories = await Category.aggregate([
            {
                $match: { type: { $eq: 'topics' } }
            },
            { $sort: { createdAt: -1 } },
            {
                $lookup: {
                    from: 'categories',
                    localField: 'category',
                    foreignField: '_id',
                    as: 'catName'
                }
            },
            {
                $addFields: {
                    catName: {
                        $first: '$catName'
                    },
                }
            },
            {
                $project: {
                    _id: 1,
                    name: 1,
                    catName: '$catName.name',
                }
            }
        ])
        if (categories.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Category does not exist!',
            })
        }

        return res.status(200).json({
            success: true,
            data: categories,
        })
    } catch (error) {
        next(error);
    }
}

exports.AdminListCategory = async (req, res, next) => {
    try {
        const perPage = 10;
        const totalRecords = await Category.count();
        const pages = Math.ceil(totalRecords / perPage);
        const pageNumber = (req.query.page === null) ? 1 : req.query.page;
        const startFrom = (pageNumber - 1) * perPage;
        const categories = await Category.find().populate('category', 'name _id').populate('author', 'name').sort({ createdAt: -1 }).skip(startFrom).limit(perPage);
        if (categories.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Category does not exist!',
            })
        }

        return res.status(200).json({
            success: true,
            data: categories,
            pages: pages,
            current: pageNumber,
            total: totalRecords,
        })
    } catch (error) {
        next(error);
    }
}

exports.ListCategoryBasedOnType = async (req, res, next) => {
    try {
        if (req.params.type === 'topics') {
            const firstCat = await Category.findOne({ name: 'topic' })
            const categories = await Category.find({ category: firstCat?._id, type: req.params.type });
            if (categories.length === 0) {
                return res.status(404).json({
                    success: false,
                })
            }
            return res.status(200).json({ success: true, data: categories })
        }

        const categories = await Category.find({ type: req.params.type, category: null });
        if (categories.length === 0) {
            return res.status(404).json({
                success: false,
            })
        }

        return res.status(200).json({ success: true, data: categories })
    } catch (error) {
        next(error);
    }
}

exports.SubCategoryList = async (req, res, next) => {
    try {
        const categories = await Category.find({ category: req.params.id })
        if (categories.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Category does not exist!',
            })
        }

        return res.status(200).json({ success: true, data: categories })
    } catch (error) {
        next(error);
    }
}

exports.EditCategory = async (req, res, next) => {
    try {
        const category = await Category.findById(req.params.id).populate('category', '_id name');
        if (!category) {
            return res.status(404).json({
                success: false,
                error: 'Category does not exist!',
            })
        }

        return res.status(200).json({ success: true, data: category })
    } catch (error) {
        next(error);
    }
}

exports.UpdateCategory = async (req, res, next) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(422).json({ success: false, error: errors.array()[0].msg });
        }

        if (req.files) {
            const data = await sharp(req.files.image.data).metadata();
            if (data.width > 1400 || data.width < 1400) {
                return res.status(400).json({ success: false, error: 'Banner image dimentions should be 1400px*300px !' });
            }

            if (data.height > 300 || data.height < 300) {
                return res.status(400).json({ success: false, error: 'Banner image dimentions should be 1400px*300px !' });
            }

            const file = req.files.image;
            const bucketName = process.env.GOOGLE_IMAGES_BUCKET;
            const name = new Date().getTime() + path.extname(req.files.image.name);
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
                    fs.unlink(uploadPath, function (err) {
                        if (err) {
                            return next(err);
                        }
                    });
                    req.body.keyword = req.body.name;
                    req.body.slug = slugify(req.body.name.trim(), '-');
                    req.body.image = `${process.env.GOOGLE_IMAGE_URL}${name}`;
                    req.body.category = req.body.category === '' ? null : req.body.category;
                    const updated = await Category.findOneAndUpdate({ _id: req.params.id }, req.body, { new: true });
                    if (!updated) {
                        return res.status(400).json({ success: false, error: 'Something went wrong!' })
                    }

                    return res.status(200).json({ success: true, msg: 'Category saved!' })
                }catch(err){
                    return next(err)
                }
            });
        }else{
            req.body.keyword = req.body.name;
            req.body.slug = slugify(req.body.name.trim(), '-');
            req.body.image = req.body.image === '' ? null : req.body.image;
            req.body.category = req.body.category === '' ? null : req.body.category;
            const category = await Category.findOneAndUpdate({ _id: req.params.id }, req.body, { new: true });
            if (!category) {
                return res.status(400).json({
                    success: false,
                    error: 'Something went wrong!',
                })
            }

            return res.status(200).json({ success: true, msg: 'Category updated!' })
        }
    } catch (error) {
        next(error);
    }
}

exports.TopicCategoryList = async (req, res, next) => {
    try {
        const tpiccats = await Category.find({ category: { $ne: null }, type: 'topics' });
        return res.status(200).json({ success: true, data: tpiccats })

    } catch (error) {
        next(error);
    }
}

exports.ArticleListCategory = async (req, res, next) => {
    try {
        const categories = await Category.find({ type: 'article', category: { $ne: null } }).sort({ createdAt: -1 });
        if (!categories?.length) {
            return res.status(404).json({
                success: false,
                error: 'Category does not exist!',
            })
        }

        return res.status(200).json({ success: true, data: categories })
    } catch (error) {
        next(error);
    }
}

exports.DeleteCategory = async (req, res, next) => {
    try {
        const subcategory = await Category.findOne({ category: req.params.id });
        if (subcategory) {
            return res.status(400).json({
                success: false,
                error: 'This category has some child category, delete those first!',
            })
        }
        
        const content = await Content.findOne({ category: req.params.id });
        if (content) {
            return res.status(400).json({
                success: false,
                error: 'This category has some child series & videos, delete those first!',
            })
        }

        const series = await Series.findOne({ category: req.params.id });
        if (series) {
            return res.status(400).json({
                success: false,
                error: 'This category has some child series, delete those first!',
            })
        }

        const video = await Video.findOne({ $or: [{ category: req.params.id }, { topic: req.params.id }] });
        if (video) {
            return res.status(400).json({
                success: false,
                error: 'This category has some child video, delete those first!',
            })
        }

        const article = await Article.findOne({ category: req.params.id });
        if (article) {
            return res.status(400).json({
                success: false,
                error: 'This category has some articles, delete those first!',
            })
        }

        const category = await Category.findById(req.params.id);
        if (!category) {
            return res.status(400).json({
                success: false,
                error: 'Category does not exist!',
            })
        }

        if (category.image !== null && category.image !== "") {
            const bucketName = process.env.GOOGLE_IMAGES_BUCKET;
            const image = category.image.substring(category.image.lastIndexOf('/') + 1)
            await storage.bucket(bucketName).file(image).delete();
        }
        await Category.findByIdAndDelete(req.params.id);

        return res.status(200).json({ success: true, msg: 'Category Deleted!' })
    } catch (error) {
        next(error);
    }
}

exports.AdminSubCategoryList = async (req, res, next) => {
    try {
        const perPage = 10;
        const totalRecords = await Category.find({category:req.params.id}).count();
        const pages = Math.ceil(totalRecords / perPage);
        const pageNumber = (req.query.page === null) ? 1 : req.query.page;
        const startFrom = (pageNumber - 1) * perPage;
        const categories = await Category.find({category:req.params.id}).populate('category', 'name _id').populate('author', 'name').sort({ createdAt: -1 }).skip(startFrom).limit(perPage);
        if (categories.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Category does not exist!',
            })
        }

        return res.status(200).json({
            success: true,
            data: categories,
            pages: pages,
            current: pageNumber,
            total: totalRecords,
        })
    } catch (error) {
        next(error);
    }
}

exports.AdminSearchCategory = async (req, res, next) => {
    try {
        const perPage = 10;
        const totalRecords = await Category.find({keyword: { $regex: req.query.text.toLowerCase() }}).count();
        const pages = Math.ceil(totalRecords / perPage);
        const pageNumber = (req.query.page === null) ? 1 : req.query.page;
        const startFrom = (pageNumber - 1) * perPage;
        const categories = await Category.find({keyword: { $regex: req.query.text.toLowerCase() }}).populate('category', 'name _id').populate('author', 'name').sort({ createdAt: -1 }).skip(startFrom).limit(perPage);
        if (categories.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Category does not exist!',
            })
        }

        return res.status(200).json({
            success: true,
            data: categories,
            pages: pages,
            current: pageNumber,
            total: totalRecords,
        })
    } catch (error) {
        next(error);
    }
}

const udpateCats = async () => {
    await Author.updateMany({ name: { $ne: null } }, { isFeatured: false }, { new: true });
}

// udpateCats();


