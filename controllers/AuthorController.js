const { validationResult } = require("express-validator");
const Article = require("../models/Article");
const storage = require('../utils/google');
const Author = require("../models/Author");
const Series = require("../models/Series");
const Video = require("../models/Video");
const slugify = require("slugify");
const path = require("path");
const fs = require("fs");

exports.AddAuthor = async (req, res, next) => {
	try {
		const errors = validationResult(req);
		if (!errors.isEmpty()) {
			return res
				.status(422)
				.json({ success: false, error: errors.array()[0].msg });
		}

		if (req.files) {
			if (req.files.image) {
				const bucketName = process.env.GOOGLE_IMAGES_BUCKET;
				const file = req.files.image;
				const name = new Date().getTime() + path.extname(req.files.image.name);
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

				req.body.keyword = req.body.name;
				req.body.image = `${process.env.GOOGLE_IMAGE_URL}${name}`;
				req.body.slug = slugify(req.body.name.trim(), "-");
				req.body.image = `${process.env.GOOGLE_IMAGE_URL}${name}`;
				const author = await Author.create(req.body);
				if (!author) {
					return res.status(404).json({
						success: false,
						msg: `Something went wrong!`,
					});
				}

				return res.status(200).json({
					success: true,
					msg: `Author created!`,
				});
			}
		}

		req.body.keyword = req.body.name;
		req.body.slug = slugify(req.body.name, "-");
		const author = await Author.create(req.body);
		if (!author) {
			return res.status(404).json({
				success: false,
				msg: `Something went wrong!`,
			});
		}

		return res.status(200).json({
			success: true,
			msg: `Author created!`,
			data: author,
		});
	} catch (err) {
		next(err);
	}
};

exports.AuthorList = async (req, res, next) => {
	try {
		const authors = await Author.find().sort({ createdAt: -1 });
		if (!authors?.length) {
			return res.status(404).json({
				success: false,
				error: `Authors does not exist!`,
			});
		}

		return res.status(200).json({
			success: true,
			data: authors,
		});
	} catch (err) {
		next(err);
	}
};

exports.AdminAuthorList = async (req, res, next) => {
	try {
		const perPage = 10;
		const totalRecords = await Author.count();
		const pages = Math.ceil(totalRecords / perPage);
		const pageNumber = req.query.page === null ? 1 : req.query.page;
		const startFrom = (pageNumber - 1) * perPage;
		const authors = await Author.find()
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
	} catch (err) {
		next(err);
	}
};


exports.ExpertAuthorList = async (req, res, next) => {
	try {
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
	} catch (err) {
		next(err);
	}
};

exports.EditAuthor = async (req, res, next) => {
	try {
		const author = await Author.findById(req.params.id);
		if (!author) {
			return res.status(404).json({
				success: false,
				error: `Authors does not exist!`,
			});
		}

		return res.status(200).json({
			success: true,
			data: author,
		});
	} catch (err) {
		next(err);
	}
};

exports.UpdateAuthor = async (req, res, next) => {
	try {
		const errors = validationResult(req);
		if (!errors.isEmpty()) {
			return res
				.status(422)
				.json({ success: false, error: errors.array()[0].msg });
		}

		if (req.files) {
			if (req.files.image) {
				const author = await Author.findById(req.params.id);
				if (author.image !== null && author.image !== "") {
					const file = author.image.substring(author.image.lastIndexOf("/") + 1);
					const bucketName = process.env.GOOGLE_IMAGES_BUCKET;
					await storage.bucket(bucketName).file(file).delete();
				}
				const file = req.files.image;
				const bucketName = process.env.GOOGLE_IMAGES_BUCKET;
				const name = new Date().getTime() + path.extname(req.files.image.name);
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

				req.body.image = `${process.env.GOOGLE_IMAGE_URL}${name}`;
				req.body.slug = slugify(req.body.name.trim(), "-");
				req.body.keyword = req.body.name;
				const newauthor = await Author.findByIdAndUpdate(req.params.id, req.body, { new: true });
				if (!newauthor) {
					return res.status(404).json({
						success: false,
						msg: `Something went wrong!`,
					});
				}

				return res.status(200).json({
					success: true,
					msg: `Author created!`,
				});
			}
		}

		req.body.keyword = req.body.name;
		req.body.slug = slugify(req.body.name.trim(), "-");
		const author = await Author.findByIdAndUpdate(req.params.id, req.body, {
			new: true,
		});
		if (!author) {
			return res.status(404).json({
				success: false,
				msg: `Something went wrong!`,
			});
		}

		return res.status(200).json({
			success: true,
			msg: `Author updated!`,
		});
	} catch (err) {
		next(err);
	}
};

exports.DeleteAuthor = async (req, res, next) => {
	try {
		const article = await Article.findOne({ author: req.params.id });
		if (article) {
			return res.status(400).json({
				success: false,
				error: `This author has some Articles, Please delete those first!`,
			});
		}
		const series = await Series.findOne({ author: req.params.id });
		if (series) {
			return res.status(400).json({
				success: false,
				error: `This author has some Series, Please delete those first!`,
			});
		}

		const video = await Video.findOne({ author: req.params.id });
		if (video) {
			return res.status(400).json({
				success: false,
				error: `This author has some Videos, Please delete those first!`,
			});
		}


		const author = await Author.findById(req.params.id);
		if (!author) {
			return res.status(400).json({
				success: false,
				error: `This author does not exist!`,
			});
		}
		if (author.image !== null && author.image !== "") {
			const file = author.image.substring(author.image.lastIndexOf("/") + 1);
			const bucketName = process.env.GOOGLE_IMAGES_BUCKET;
			await storage.bucket(bucketName).file(file).delete();
		}

		await Author.findByIdAndDelete(req.params.id);

		return res.status(200).json({
			success: true,
			msg: "Author deleted!",
		});
	} catch (err) {
		next(err);
	}
};

exports.UpdateFeaturedAuthor = async (req, res, next) => {
	try {
		const author = await Author.findByIdAndUpdate(req.params.id, req.body, {
			new: true,
		});
		if (!author) {
			return res.status(401).json({
				success: false,
				error: "Something went wrong!",
			});
		}

		return res.status(200).json({
			success: true,
			msg: "updated!",
		});
	} catch (err) { next(err) }
};

exports.SingleAuthor = async (req, res, next) => {
	try {
		const author = await Author.findOne({ slug: req.params.slug });
		if (!author) {
			return res.status(401).json({
				success: false,
				error: "Something went wrong!",
			});
		}

		return res.status(200).json({
			success: true,
			data: author,
		});
	} catch (err) {
		next(err)
	}
};
