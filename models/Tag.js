// Keyword
const mongoose = require("mongoose");
const TagSchema = new mongoose.Schema({
    video: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Video',
        default: null,
    },
    keyword: {
        type: String,
        lowercase: true,
        default: null
    },
    type: {
        type: String,
        enum: ['arabic', 'english'],
        default: 'english'
    },
    isLive: {
        type: Boolean,
        default: false
    },
    description: {
        type: String,
        default: null
    },
}, { timestamps: { createdAt: true, updatedAt: true } });

const Tag = mongoose.model('Tag', TagSchema);
module.exports = Tag;