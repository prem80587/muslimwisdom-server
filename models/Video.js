const mongoose = require("mongoose");
const VideoSchema = new mongoose.Schema({
    title: {
        type: String,
        unique: true,
        required: [true, 'Video title is empty!']
    },
    keyword: {
        type: String,
        lowercase: true,
        default: null,
    },
    episode: {
        type: Number,
    },
    subtitle: {
        type: String,
        lowercase: true,
        default: null,
    },
    season: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Season',
        default: null,
    },
    series: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Series',
        default: null,
    },
    docs: {
        type: String,
        lowercase: true,
        default: null,
    },
    preview: {
        type: String,
        lowercase: true,
        default: null,
    },
    video: {
        type: String,
        lowercase: true,
        default: null,
    },
    audio: {
        type: String,
        lowercase: true,
        default: null,
    },
    duration: {
        type: String,
        lowercase: true,
        default: null,
    },
    thumbnail: {
        type: String,
        lowercase: true,
        default: null,
    },
    banner: {
        type: String,
        lowercase: true,
        default: null,
    },
    type: {
        type: String,
        enum: ['video', 'series', 'audio', 'doc', 'episode'],
        default: 'video',
        required: [true, 'Type must be selected!']
    },
    slug: {
        type: String,
        lowercase: true,
    },
    author: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Author',
        default: null,
    },
    category: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Category',
        default: null,
    },
    topic: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Category',
        default: null,
    },
    description: {
        type: String,
    },
    langsubtitle: {
        type: String,
        lowercase: true,
        default: 'english'
    },
    status: {
        type: Number,
        default: null,
    },
}, { timestamps: { createdAt: true, updatedAt: false } });
VideoSchema.index({ title: 'text', description: 'text', keyword: 'text' });
const Video = mongoose.model('Video', VideoSchema);
module.exports = Video;