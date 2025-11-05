const ChatHistory = require('../models/ChatHistory')
const Project = require('../models/Project')
const mongoose = require("mongoose")
const cron = require('node-cron')

const addMonths = (date, months) => {
    date.setMonth(date.getMonth() + months);
    return date;
}

exports.create = async (req, res, next) => {
    try {
        req.body.user = req.user._id;
        req.body.title = `project name`;
        req.body.keyword = req.body.title;
        req.body.expire = addMonths(new Date(), +6);
        const created = await Project.create(req.body);
        if (!created) {
            return res.status(401).json({
                success: true,
                error: `Something went wrong!`
            });
        }

        return res.status(200).json({
            success: true,
            data: created,
            message: `Project added successfully!`
        });
    } catch (error) {
        next(error);
    }
}

exports.UserLatestProject = async (req, res, next) => {
    try {
        const project = await Project.find({ user: req.user._id, isDeleted: false, type: req.query.type }).sort({ _id: -1 }).limit(1);

        if (!project?.length) {
            req.body.user = req.user._id;
            req.body.type = req.query.type;
            req.body.title = `project name`;
            req.body.keyword = req.body.title;
            req.body.expire = addMonths(new Date(), -6);
            const created = await Project.create(req.body);
            if (!created) {
                return res.status(401).json({
                    success: true,
                    error: `Something went wrong!`
                });
            }
            return res.status(200).json({
                success: true,
                data: created,
            });
        }

        return res.status(200).json({
            success: true,
            data: project[0],
        });
    } catch (err) {
        next(err);
    }
}

exports.SaveChatHistory = async (req, res, next) => {
    try {
        req.body.user = req.user._id;
        const history = await ChatHistory.create(req.body);

        if (!history) {
            return res.status(401).json({
                success: true,
                error: 'Something went wrong!',
            });
        }

        const histories = await ChatHistory.find({ project: req.body.project, type: req.body.type === 'inside' ? 'inside' : 'outside' });
        return res.status(200).json({
            success: true,
            data: histories,
        });
    } catch (err) {
        next(err);
    }
}

exports.InsideProjectPrompts = async (req, res, next) => {
    try {
        const histories = await ChatHistory.find({ project: req.params.id, type: 'inside' });

        return res.status(200).json({
            success: true,
            data: histories,
        });
    } catch (err) {
        next(err);
    }
}

exports.OutsideProjectPrompts = async (req, res, next) => {
    try {
        const histories = await ChatHistory.find({ project: req.params.id, type: req.params.type });

        return res.status(200).json({
            success: true,
            data: histories,
        });
    } catch (err) {
        next(err);
    }
}

exports.UserProjects = async (req, res, next) => {
    try {
        let projects;
        if (req.params.type === 'all') {
            projects = await Project.find({ user: req.user._id, isDeleted: false }).sort({ createdAt: req.query.filter });
        } else {
            projects = await Project.find({ user: req.user._id, isDeleted: false, type: req.params.type }).sort({ createdAt: req.query.filter });
        }

        if (!projects?.length) {
            return res.status(401).json({
                success: true,
                error: 'Project does not exist!',
            });
        }

        return res.status(200).json({
            success: true,
            data: projects,
        });
    } catch (err) {
        next(err);
    }
}

exports.FilterProject = async (req, res, next) => {
    try {
        const chats = await ChatHistory.aggregate([
            { $match: { user: req?.user?._id, isDeleted: false, type: req.query.text } },
            { $group: { _id: { project: "$project" } } }
        ])

        const projectIds = chats.map(({ _id }) => _id?.project);
        const projects = await Project.find({ _id: { $in: projectIds }, isDeleted: false, })

        return res.status(200).json({
            success: true,
            data: projects
        });
    } catch (err) {
        next(err);
    }
}

exports.UpdateProject = async (req, res, next) => {
    try {
        const project = await Project.findById(req.params.id);
        if (!project) {
            return res.status(202).json({
                success: false,
                error: 'Project does not exist!'
            });
        }

        const Oldproject = await Project.findOne({ _id: { $ne: new mongoose.Types.ObjectId(req.params.id) }, title: req.body.title });
        if (Oldproject && Oldproject?.title === req.body.title) {
            return res.status(422).json({
                success: false,
                error: 'Project name should be unique!'
            });
        }

        req.body.keyword = req.body.title;
        const updated = await Project.findByIdAndUpdate(req.params.id, req.body, { new: true });
        if (!updated) {
            return res.status(404).json({
                success: false,
                error: 'Something went wrong !'
            });
        }

        return res.status(200).json({
            success: true,
            data: updated,
            msg: 'Project updated successfully !'
        });
    } catch (err) {
        next(err);
    }
}

exports.SearchProject = async (req, res, next) => {
    try {
        let projects;
        if (req.params.type === 'all') {
            projects = await Project.find({
                user: req?.user?._id,
                isDeleted: false,
                title: { $regex: req.query.text.toLowerCase() }
            }).sort({ createdAt: req.query.filter })
        } else {
            projects = await Project.find({
                user: req?.user?._id,
                isDeleted: false,
                type: req.params.type,
                title: { $regex: req.query.text.toLowerCase() }
            }).sort({ createdAt: req.query.filter })
        }

        return res.status(200).json({
            success: true,
            data: projects
        });
    } catch (err) {
        next(err);
    }
}

exports.ChatPrompts = async (req, res, next) => {
    try {
        const histories = await ChatHistory.find({ project: req.params.id, type: req.params.type });

        return res.status(200).json({
            success: true,
            data: histories,
        });
    } catch (err) {
        next(err);
    }
}

exports.DeleteProject = async (req, res, next) => {
    try {
        const IDS = req.body.id;
        const isDeletedProject = await Project.updateMany({ _id: { $in: IDS } }, {
            isDeleted: true,
            updated_at: new Date()
        }, { new: true });

        if (isDeletedProject) {
            await ChatHistory.updateMany({ project: { $in: IDS } }, {
                isDeleted: true,
                updatedAt: new Date()
            }, { new: true });
        }

        const projects = await Project.find({ user: req.user._id, isDeleted: false, type: req.body.type }).sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            data: projects,
            message: "Project deleted successfully!",
        })

    } catch (err) {
        next(err);
    }
}

const DeleteProjectSixmonths = async () => {
    try {
        const projects = await Project.find();
        projects.forEach(async (item) => {
            const expire = addMonths(new Date(item.createdAt), +6);
            const expireSec = new Date(expire).getTime();
            const todaySec = new Date().getTime();
            if (expireSec < todaySec) {
                await ChatHistory.deleteMany({ project: item._id });
                await ChatHistory.deleteOne({ _id: item._id });
            }
        })
    } catch (err) {
        console.log(err)
    }
}

const CronJob = cron.schedule('0 59 23 * * *', () => {
    DeleteProjectSixmonths();
});
CronJob.start();