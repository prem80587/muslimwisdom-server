const mongoose = require("mongoose");
const SeriesSchema = new mongoose.Schema({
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
    subtitle: {
        type: String,
        default: null,
    },
    trailer: {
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
    status: {
        type: Number,
        default: null,
    },
    type: {
        type: String,
        default: 'series',
    },
    isSeries: {
        type: Boolean,
        default: true
    },
    isRecomended: {
        type: Boolean,
        default: false
    }
}, { timestamps: { createdAt: true, updatedAt: false } });
SeriesSchema.index({ title: 'text', description: 'text', keyword: 'text' });
const Series = mongoose.model('Series', SeriesSchema);
module.exports = Series;