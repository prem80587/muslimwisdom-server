const Prompt = require('../models/Prompt')
const { validationResult } = require('express-validator')

exports.AddPrompt = async (req, res, next) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(422).json({ success: false, error: errors.array()[0].msg });
        }
        req.body.keyword = req.body.title;
        const created = await Prompt.create(req.body);
        if (!created) {
            return res.status(404).json({
                success: false,
                error: 'Something went wrong!'
            })
        }

        return res.status(200).json({
            success: true,
            msg: 'Featured content saved!'
        })
    } catch (error) {
        next(error);
    }
}

exports.PromptList = async (req, res, next) => {
    try {
        const prompts = await Prompt.find().sort({ createdAt: -1 });
        if (!prompts?.length) {
            return res.status(404).json({
                success: false,
                error: 'Featured content does not exist!'
            })
        }

        return res.status(200).json({
            success: true,
            data: prompts
        })
    } catch (error) {
        next(error);
    }
}

exports.PromptEdit = async (req, res, next) => {
    try {
        const prompt = await Prompt.findById(req.params.id);
        if (!prompt) {
            return res.status(404).json({
                success: false,
                error: 'Featured content does not exist!'
            })
        }

        return res.status(200).json({
            success: true,
            data: prompt
        })
    } catch (error) {
        next(error);
    }
}

exports.UpdatePrompt = async (req, res, next) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(422).json({ success: false, error: errors.array()[0].msg });
        }

        req.body.keyword = req.body.title;
        const updated = await Prompt.findByIdAndUpdate(req.params.id, req.body, { new: true });
        if (!updated) {
            return res.status(404).json({
                success: false,
                error: 'Something went wrong!'
            })
        }

        return res.status(200).json({
            success: true,
            msg: 'Featured content updated!'
        })
    } catch (error) {
        next(error);
    }
}

exports.DeletePrompt = async (req, res, next) => {
    try {
        const deleted = await Prompt.findByIdAndDelete(req.params.id);
        if (!deleted) {
            return res.status(404).json({
                success: false,
                error: 'Something went wrong!'
            })
        }

        return res.status(200).json({
            success: true,
            msg: 'Featured content deleted!'
        })
    } catch (error) {
        next(error);
    }
}

exports.PromptListForUser = async (req, res, next) => {
    try {
        const prompts = await Prompt.find().sort({ createdAt: -1 }).select(['title', '_id']).limit(10);
        if (!prompts?.length) {
            return res.status(404).json({
                success: false,
                error: 'Featured content does not exist!'
            })
        }

        return res.status(200).json({
            success: true,
            data: prompts
        })
    } catch (error) {
        console.log(error)
        next(error);
    }
}

exports.SearchPromptForUser = async (req, res, next) => {
    try {
        const search = req.query.text.toLowerCase();
        const prompts = await Prompt.find({
            $or: [{ keyword: { $regex: search } }],
        }).select(['title', '_id']);
        if (!prompts?.length) {
            return res.status(404).json({
                success: false,
                error: 'Featured content does not exist!'
            })
        }

        return res.status(200).json({
            success: true,
            data: prompts
        })
    } catch (error) {
        console.log(error)
        next(error);
    }
}

exports.SinglePrompt = async (req, res, next) => {
    try {
        const prompt = await Prompt.findById(req.params.id);
        if (!prompt) {
            return res.status(404).json({
                success: false,
                error: 'Featured content does not exist!'
            })
        }

        return res.status(200).json({
            success: true,
            data: prompt
        })
    } catch (error) {
        console.log(error)
        next(error);
    }
}