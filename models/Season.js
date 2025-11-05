const mongoose = require("mongoose");
const SeasonSchema = new mongoose.Schema({
    title: {
        type: Number,
    },
    name: {
        type: String,
        default: null,
    },
    keyword: {
        type: String,
        lowercase: true,
        default:null,
    },
    episods: {
        type: String,
        lowercase: true,
        default: null,
    },
    trailer: {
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
    series: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Series',
        default: null,
    },
    status: {
        type: Number,
        default: null,
    },
}, { timestamps: { createdAt: true, updatedAt: false } });

const Season = mongoose.model('Season', SeasonSchema);
module.exports = Season;