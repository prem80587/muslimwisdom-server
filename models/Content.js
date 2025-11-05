const mongoose = require("mongoose");

const ContentSchema = new mongoose.Schema({
    category: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Category',
        default: null,
    },
    video: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Video',
        default: null,
    },
    series: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Series',
        default: null,
    },
    article: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Article',
        default: null,
    },
}, { timestamps: { createdAt: true, updatedAt: false } });

const Content = mongoose.model('Content', ContentSchema);
module.exports = Content;