const ArticleContent = require('../models/ArticleContent');
const { validationResult } = require('express-validator');
const PasswordToken = require("../models/PasswordToken");
const WatchCritique = require('../models/WatchCritique');
const PlaylistItem = require("../models/PlaylistItem");
const WatchHistory = require("../models/WatchHistory");
const FileContent = require('../models/FileContent');
const CurrentPlan = require("../models/CurrentPlan");
const EmailVerify = require("../models/EmailVerify");
const ChatHistory = require("../models/ChatHistory");
const WatchAgain = require("../models/WatchAgain");
const WatchLater = require("../models/WatchLater");
const WatchItem = require("../models/WatchItem");
const Subscribe = require("../models/Subscribe");
const Favorite = require("../models/Favorite");
const Playlist = require("../models/Playlist");
const Payment = require("../models/Payment");
const Project = require("../models/Project");
const storage = require('../utils/google');
const Author = require("../models/Author");
const Video = require("../models/Video");
const Scrap = require('../models/Scrap');
const User = require("../models/User");
const Tour = require("../models/Tour");
const Trial = require("../models/Trial");
const mongoose = require('mongoose');
const jwt = require("jsonwebtoken");
const OpenAIApi = require("openai");
const bcrypt = require('bcryptjs');
const path = require('path');
const fs = require("fs");
const openai = new OpenAIApi({ apiKey: process.env.OPENAI_API_KEY });

exports.AdminLogin = async (req, res, next) => {
    try {
        if (req.body.email === "" || !req.body.email) {
            return res.status(400).json({
                success: false,
                error: 'Email is required!'
            });
        }

        if (req.body.password === "" || !req.body.password) {
            return res.status(400).json({
                success: false,
                error: 'Password is required!'
            });
        }

        const user = await User.findOne({ email: req.body.email, $or: [{ role: 'admin' }, { role: 'superadmin' }] });
        if (!user) {
            return res.status(200).json({
                success: false,
                error: 'User does not exist'
            })
        }
        let matched = await bcrypt.compare(req.body.password, user.password);
        if (matched === true) {
            const token = jwt.sign({ id: user._id }, process.env.TOKEN_KEY, { expiresIn: '24h' });
            jwt.verify(token, process.env.TOKEN_KEY, function (err, decoded) {
                if (err) {
                    res.status(401).json({
                        success: false,
                        message: err.message
                    });
                } else {
                    return res.cookie('auth', token, {
                        maxAge: 1000 * 60 * 60 * 24,
                        expires: 1000 * 60 * 60 * 24,
                        Domain: process.env.ORIGIN_URL,
                        path: '/',
                        secure: true,
                        httpOnly: false,
                        SameSite: 'none'
                    }).send({
                        success: true,
                        token: token,
                        message: 'Login successfully!'
                    });
                }
            });
        } else {
            return res.status(400).json({
                success: false,
                error: 'Oops! Please check your email and password.'
            })
        }
    } catch (err) {
        next(err)
    }
}

exports.Dashboard = async (req, res, next) => {
    try {
        return res.status(200).json({ success: true, message: 'You Logged In!' })
    } catch (error) {
        next(error);
    }
}

exports.Verification = async (req, res, next) => {
    try {
        const tour = await Tour.findOne({ user: req.user._id });
        const user = await User.findById(req.user._id).populate('currentplan');
        return res.status(200).json({ success: true, data: req.user.role, user: user, tour: tour });
    } catch (error) {
        next(error);
    }
}

exports.UserList = async (req, res, next) => {
    try {
        if (req.query.page) {
            const perPage = 10;
            const totalRecords = await User.count();
            const pages = Math.ceil(totalRecords / perPage);
            const pageNumber = (req.query.page === null) ? 1 : req.query.page;
            const startFrom = (pageNumber - 1) * perPage;
            const users = await User.find({ role: 'user' }).sort({ _id: -1 }).limit(perPage)
                .skip(startFrom)
                .exec();
            // const count = await User.countDocuments();
            if (users.length > 0) {
                return res.status(200).json({
                    success: true,
                    data: users,
                    pages: pages,
                    current: pageNumber,
                    total: totalRecords,
                });
            }
            return res.status(400).json({ success: false, error: 'Users does not exist in our database!' });
        }

        const users = await User.find({ role: 'user' }).sort({ _id: -1 }).limit(10).exec();
        if (users.length > 0) {
            return res.status(200).json({
                success: true,
                data: users,
            });
        }
        return res.status(400).json({ success: false, error: 'Users does not exist in our database!' });
    } catch (error) {
        next(error);
    }
}

exports.AdminProfile = async (req, res, next) => {
    try {
        const user = await User.findById(req.user._id).select('-password');
        return res.status(200).json({
            success: true,
            data: user,
        });
    } catch (error) {
        next(error);
    }
}

exports.AdminLogout = async (req, res, next) => {
    try {
        res.clearCookie('auth');
        return res.status(200).json({ success: true, redirect: '/admin/login' });
    } catch (error) {
        next(error);
    }
}

exports.FileUploader = async (req, res, next) => {
    try {
        const file = req.files.upload;
        const bucketName = process.env.GOOGLE_IMAGES_BUCKET
        const name = new Date().getTime() + path.extname(req.files.upload.name);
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
                fs.unlink(uploadPath, function (err) {
                    if (err) {
                        return next(err);
                    }
                });
                const url = `${process.env.GOOGLE_IMAGE_URL}${name}`;
                return res.status(200).json({
                    success: true,
                    fileName: name,
                    uploaded: 1,
                    url: url
                });
            } catch (err) {
                next(err)
            }
        });
    } catch (err) {
        return next(err)
    }
}

exports.GetItemUrl = async (req, res, next) => {
    try {
        if (!req.params.type || !req.params.id) {
            return res.status(404).json({
                success: false,
                error: 'Please check params!'
            })
        }
        const videoFile = await Video.findById(req.params.id);
        if (videoFile?.video === null || videoFile?.video === '') {
            return res.status(400).json({
                success: false,
                error: 'Video file does not exist!'
            })
        }

        if (!req.params.type || !req.params.id) {
            return res.status(404).json({
                success: false,
                error: 'Please check params!'
            })
        }
        let data;
        if (req.params.type === 'series' || req.params.type === 'video') {
            const video = await Video.aggregate([
                { $match: { type: req.params.type, _id: new mongoose.Types.ObjectId(req.params.id) } },
                {
                    $lookup: {
                        from: 'playlistitems',
                        let: {
                            video: "$_id",
                            user: req.user._id
                        },
                        pipeline: [
                            {
                                $match: {
                                    $expr: {
                                        $and: [
                                            { $eq: ["$video", "$$video"] },
                                            { $eq: ["$user", "$$user"] }
                                        ]
                                    }
                                }
                            }
                        ],
                        as: 'playlistitems',
                    },
                },
                {
                    $lookup: {
                        from: 'favorites',
                        let: {
                            video: "$_id",
                            user: req.user._id
                        },
                        pipeline: [
                            {
                                $match: {
                                    $expr: {
                                        $and: [
                                            { $eq: ["$video", "$$video"] },
                                            { $eq: ["$user", "$$user"] }
                                        ]
                                    }
                                }
                            }
                        ],
                        as: 'favorites',
                    },
                },
                {
                    $lookup: {
                        from: 'watchlaters',
                        let: {
                            video: "$_id",
                            user: req.user._id
                        },
                        pipeline: [
                            {
                                $match: {
                                    $expr: {
                                        $and: [
                                            { $eq: ["$video", "$$video"] },
                                            { $eq: ["$user", "$$user"] }
                                        ]
                                    }
                                }
                            }
                        ],
                        as: 'watchlaters',
                    },
                },
                {
                    $lookup: {
                        from: 'watchitems',
                        let: {
                            video: "$_id",
                            user: req.user._id
                        },
                        pipeline: [
                            {
                                $match: {
                                    $expr: {
                                        $and: [
                                            { $eq: ["$video", "$$video"] },
                                            { $eq: ["$user", "$$user"] }
                                        ]
                                    }
                                }
                            }
                        ],
                        as: 'watchitems',
                    },
                },
                {
                    $lookup: {
                        from: 'watchhistories',
                        let: {
                            video: "$_id",
                            user: req.user._id
                        },
                        pipeline: [
                            {
                                $match: {
                                    $expr: {
                                        $and: [
                                            { $eq: ["$video", "$$video"] },
                                            { $eq: ["$user", "$$user"] }
                                        ]
                                    }
                                }
                            }
                        ],
                        as: 'watchhistories',
                    },
                },
                {
                    $lookup: {
                        from: 'series',
                        localField: 'series',
                        foreignField: '_id',
                        as: 'seriesinfo',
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
                        watchhistories: {
                            $first: '$watchhistories'
                        },
                        authorinfo: {
                            $first: '$authorinfo'
                        }
                    }
                },
                {
                    $addFields: {
                        watchitems: {
                            $first: '$watchitems'
                        }
                    }
                },
                {
                    $addFields: {
                        seriesinfo: {
                            $first: '$seriesinfo'
                        }
                    }
                },
                {
                    $addFields: {
                        favorites: {
                            $first: '$favorites'
                        }
                    }
                },
                {
                    $addFields: {
                        watchlaters: {
                            $first: '$watchlaters'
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
                        duration: 1,
                        series: 1,
                        authorinfo: "$authorinfo",
                        seriesid: "$seriesinfo._id",
                        seriestitle: "$seriesinfo.title",
                        favorites: '$favorites.video',
                        watchlaters: '$watchlaters.video',
                        playlistitems: '$playlistitems',
                        currentduration: "$watchitems.currentduration",
                        watchhistories: "$watchhistories._id",
                    },
                }
            ]);
            const bucketName = process.env.GOOGLE_VIDEO_BUCKET;
            const options = {
                action: 'read',
                expires: Date.now() + 15 * 60 * 1000,
            };
            const [url] = await storage.bucket(bucketName).file(video[0].video).getSignedUrl(options);
            video[0].video = url;
            const WatchCritiqueItem = await WatchCritique.findOne({ video: video[0]?._id })
            const follow = await Subscribe.findOne({ series: video[0].series, user: req.user._id }).select(['status']);
            video[0].follow = follow;
            // if (video[0].video !== "" && video[0].video !== null) {
            //     const file = video[0].video.split('.').pop()
            //     const response = await axios.get(video[0].video, { responseType: 'arraybuffer' });
            //     const imageBuffer = Buffer.from(response.data, 'binary');
            //     const base64Image = `data:video/${file};base64,${imageBuffer.toString('base64')}`;
            //     video[0].video = base64Image;
            // }

            return res.status(200).json({
                success: true,
                data: video[0],
                WatchCritique: WatchCritiqueItem
            })

        }
        if (req.params.type === 'doc') {
            data = await Video.findOne({ type: req.params.type, _id: req.params.id }).select(['docs'])
        }
        if (req.params.type === 'audio') {
            data = await Video.findOne({ type: req.params.type, _id: req.params.id }).select(['audio', 'duration'])
        }
        if (!data) {
            return res.status(404).json({
                success: false,
                error: 'File does not exist!'
            })
        }
        return res.status(200).json({
            success: true,
            data: data
        })
    } catch (err) {
        next(err)
    }
}

exports.AdminCreate = async (req, res, next) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(422).json({ success: false, error: errors.array()[0].msg });
        }

        if (req.body.password !== '') {
            const salt = await bcrypt.genSalt(10);
            req.body.password = await bcrypt.hash(req.body.password, salt);
        }

        req.body.role = 'admin';
        const user = await User.create(req.body);
        if (!user) {
            return res.status(404).json({
                success: false,
                error: `Something went wrong!`
            });
        }

        return res.status(200).json({
            success: true,
            msg: `Admin created!`
        });
    } catch (err) {
        next(err)
    }
}

exports.AdminEdit = async (req, res, next) => {
    try {
        const user = await User.findById(req.params.id).select(['-password']);
        if (!user) {
            return res.status(404).json({
                success: false,
                error: `User does not exist!`
            });
        }

        return res.status(200).json({
            success: true,
            data: user
        });
    } catch (err) {
        next(err)
    }
}

exports.AdminUpdate = async (req, res, next) => {
    try {
        const user = await User.findByIdAndUpdate(req.params.id, req.body, { new: true });
        if (!user) {
            return res.status(404).json({
                success: false,
                error: `User does not exist!`
            });
        }

        return res.status(200).json({
            success: true,
            msg: 'User updated!'
        });
    } catch (err) {
        next(err)
    }
}

exports.UpdateProfile = async (req, res, next) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(422).json({ success: false, error: errors.array()[0].msg });
        }

        const user = await User.findById(req.params.id);
        if (!user) {
            return res.status(404).json({
                success: false,
                error: `User does not exist!`
            });
        }

        if ((req.body.oldpassword !== '' && req.body.password === '') || (req.body.oldpassword === '' && req.body.password !== '')) {
            return res.status(404).json({
                success: false,
                error: `Do you want update password ?, Old password & new password both are required!`
            });
        }

        if (req.body.oldpassword !== '' && req.body.password !== '') {
            const matched = await bcrypt.compare(req.body.oldpassword, user.password);
            if (matched) {
                return res.status(404).json({
                    success: false,
                    error: `Old password does'nt match, Please try to forgot password!`
                });
            }
            const salt = await bcrypt.genSalt(10);
            req.body.password = await bcrypt.hash(req.body.password, salt);
        }

        const updated = await User.updateOne({ _id: req.params.id }, req.body, { new: true });

        if (!updated) {
            return res.status(404).json({
                success: false,
                error: `Something went wrong!`
            });
        }

        return res.status(200).json({
            success: true,
            error: `Profile udpated!`
        });
    } catch (err) {
        next(err)
    }
}

exports.AdminDelete = async (req, res, next) => {
    try {
        const user = await User.findByIdAndDelete(req.params.id);
        if (!user) {
            return res.status(404).json({
                success: false,
                error: `User does not exist!`
            });
        }

        return res.status(200).json({
            success: true,
            msg: 'User deleted!'
        });
    } catch (err) {
        next(err)
    }
}

exports.AdminList = async (req, res, next) => {
    try {
        const users = await User.find({ role: 'admin' }).sort({ createdAt: -1 }).select(['-password']);
        if (!users?.length) {
            return res.status(404).json({
                success: false,
                error: 'Admin list is empty!'
            })
        }
        return res.status(200).json({
            success: true,
            data: users
        })
    } catch (error) {
        next(error)
    }
}

exports.isLogin = async (req, res, next) => {
    try {
        const isToken = req.headers['authorization'];
        if (isToken === undefined || !isToken.startsWith('Bearer')) {
            return res.status(401).json({
                success: false,
                error: 'Unauthorize user'
            });
        }

        const token = req.headers.authorization.split(" ")[1];
        const decoded = jwt.verify(token, process.env.TOKEN_KEY);
        const currentTime = Math.floor(Date.now() / 1000);
        if (decoded.exp < currentTime) {
            return res.status(401).send({ redirect: true, location: '/login', error: 'Token expired' })
        }

        return res.status(200).json({
            success: true
        })
    } catch (error) {
        next(error)
    }
}

exports.AdminDashboard = async (req, res, next) => {
    try {
        const users = await User.count();
        const authors = await Author.count();
        const monthlyUsers = await User.aggregate([
            {
                $match: {
                    $expr: {
                        $eq: [{ $month: '$createdAt' }, { $month: new Date() }],
                    },
                }
            },
            { $count: "total" }
        ]);
        const weeklyUsers = await User.aggregate([
            {
                $match: {
                    $expr: {
                        $eq: [{ $week: '$createdAt' }, { $week: new Date() }],
                    },
                }
            },
            { $count: "total" }
        ]);

        const friendsUser = await User.aggregate([
            { $match: { where: 'friends' } },
            { $count: "total" }
        ]);
        const youtubeUser = await User.aggregate([
            { $match: { where: 'youtube' } },
            { $count: "total" }
        ]);
        const instapageUser = await User.aggregate([
            { $match: { where: 'insta-page' } },
            { $count: "total" }
        ]);
        const instaadUser = await User.aggregate([
            { $match: { where: 'insta-ad' } },
            { $count: "total" }
        ]);
        const oninternetUser = await User.aggregate([
            { $match: { where: 'on-internet' } },
            { $count: "total" }
        ]);
        const otherUser = await User.aggregate([
            { $match: { where: 'other' } },
            { $count: "total" }
        ]);

        return res.status(200).json({
            success: true,
            data: {
                users,
                authors,
                otherUser: otherUser[0]?.total,
                weeklyUsers: weeklyUsers[0]?.total,
                youtubeUser: youtubeUser[0]?.total,
                instaadUser: instaadUser[0]?.total,
                friendsUser: friendsUser[0]?.total,
                monthlyUsers: monthlyUsers[0]?.total,
                instapageUser: instapageUser[0]?.total,
                oninternetUser: oninternetUser[0]?.total,
            }
        })
    } catch (error) {
        next(error)
    }
}

exports.DeleteUser = async (req, res, next) => {
    try {
        await Favorite.deleteMany({ user: req.params.id });
        await EmailVerify.deleteMany({ user: req.params.id });
        await PasswordToken.deleteMany({ userid: req.params.id });
        await PlaylistItem.deleteMany({ user: req.params.id });
        await Playlist.deleteMany({ user: req.params.id });
        await WatchAgain.deleteMany({ user: req.params.id });
        await WatchHistory.deleteMany({ user: req.params.id });
        await WatchItem.deleteMany({ user: req.params.id });
        await WatchLater.deleteMany({ user: req.params.id });
        await Project.deleteMany({ user: req.params.id });
        await ChatHistory.deleteMany({ user: req.params.id });
        await CurrentPlan.deleteMany({ user: req.params.id });
        await Payment.deleteMany({ user: req.params.id });
        await Trial.deleteMany({ user: req.params.id });

        const isFiles = await Scrap.find({ user: req.params.id });
        if (isFiles.length > 0) {
            isFiles.forEach(async (item) => {
                await openai.beta.assistants.files.del(item.assistant, item.file_id);
                await openai.beta.assistants.del(item.assistant);
            });
            await Scrap.deleteMany({ user: req.params.id });
        }
        await User.deleteOne({ _id: req.params.id });
        return res.status(200).json({
            success: true,
            msg: 'User deleted!'
        })

    } catch (err) {
        return next(err)
    }
}

exports.UpdateUserTour = async (req, res, next) => {
    try {
        const isTour = await Tour.findOne({ user: req.user._id });
        if (!isTour) {
            req.body.user = req.user._id
            const created = await Tour.create(req.body);
            if (!created) {
                return res.status(404).json({
                    success: false,
                    error: 'Something went wrong'
                });
            }
            return res.status(200).json({
                success: true,
                tour: created
            });
        }

        const updated = await Tour.findByIdAndUpdate(isTour._id, req.body, { new: true });
        return res.status(200).json({
            success: true,
            tour: updated
        });
    } catch (err) {
        next(err);
    }
}

exports.StartUserTour = async (req, res, next) => {
    try {
        const isTour = await Tour.findOne({ user: req.user._id });
        if (!isTour) {
            if (!created) {
                return res.status(404).json({
                    success: false,
                    error: 'Something went wrong'
                });
            }
        }
        const updated = await Tour.findByIdAndUpdate(isTour._id, req.body, { new: true });
        return res.status(200).json({
            success: true,
            tour: updated
        });
    } catch (err) {
        next(err);
    }
}

exports.UserSearch = async (req, res, next) => {
    try {
        const perPage = 10;
        const totalRecords = await User.count({
            $or: [
                { firstname: { $regex: req.query.text.toLowerCase() }, role: 'user' },
                { lastname: { $regex: req.query.text.toLowerCase() }, role: 'user' },
                { email: { $regex: req.query.text.toLowerCase() }, role: 'user' },
            ]
        });
        const pages = Math.ceil(totalRecords / perPage);
        const pageNumber = (req.query.page === null) ? 1 : req.query.page;
        const startFrom = (pageNumber - 1) * perPage;
        const users = await User.find(
            {
                $or: [
                    { firstname: { $regex: req.query.text.toLowerCase() }, role: 'user' },
                    { lastname: { $regex: req.query.text.toLowerCase() }, role: 'user' },
                    { email: { $regex: req.query.text.toLowerCase() }, role: 'user' },
                ]
            }
        ).sort({ _id: -1 }).limit(perPage).skip(startFrom).exec();
        if (users.length > 0) {
            return res.status(200).json({
                success: true,
                data: users,
                pages: pages,
                current: pageNumber,
                total: totalRecords,
            });
        }
        return res.status(200).json({
            success: true,
            data: users
        });
    } catch (err) {
        next(err);
    }
}

exports.WordCounter = async (req, res, next) => {
    try {
        const currentplan = await CurrentPlan.findOne({ user: req.user._id });
        if (currentplan) {
            const chatwords = await ChatHistory.aggregate([
                {
                    $match: {
                        user: new mongoose.Types.ObjectId(req.user._id),
                        createdAt: { $gte: currentplan?.startedAt, $lt: currentplan?.expiredAt }
                    },
                },
                { $project: { wordCount: { $size: { $split: ["$airesponse", " "] } } } },
                { $group: { _id: null, totalWords: { $sum: "$wordCount" } } }
            ]);

            let totalWords = chatwords[0]?.totalWords ? chatwords[0]?.totalWords : 0;
            await User.findByIdAndUpdate(req.user._id, { total_words: totalWords }, { new: true })

            return res.status(200).json({
                success: true,
                isplan: true,
                data: totalWords
            });
        }

        const chatwords = await ChatHistory.aggregate([
            { $match: { user: new mongoose.Types.ObjectId(req.user._id) }, },
            { $project: { wordCount: { $size: { $split: ["$airesponse", " "] } } } },
            { $group: { _id: null, totalWords: { $sum: "$wordCount" } } }
        ]);

        let totalWords = chatwords[0]?.totalWords ? chatwords[0]?.totalWords : 0;
        await User.findByIdAndUpdate(req.user._id, { total_words: totalWords }, { new: true })
        return res.status(200).json({
            success: true,
            isplan: false,
            data: totalWords
        });
    } catch (err) {
        return next(err)
    }
}

