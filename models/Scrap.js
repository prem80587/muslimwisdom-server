const mongoose = require("mongoose");

const ScrapSchema = new mongoose.Schema({
    title: {
        type: String,
        default: null,
    },
    name: {
        type: String,
        default: null,
    },
    file: {
        type: String,
        default: null,
    },
    local: {
        type: String,
        default: null,
    },
    status: {
        type: Number,
        default: 0,
    },
    file_id: {
        type: String,
        default: null,
    },
    assistant: {
        type: String,
        default: null,
    },
    islive: {
        type: Boolean,
        default: false,
    },
    link: {
        type: String,
        default: null,
    },
    type: {
        type: String,
        enum: ['file', 'link'],
        default: 'file',
    },
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null,
    },
    vector_id: {
        type: String,
        default: null,
    },
}, { timestamps: { createdAt: true, updatedAt: true } });

const Scrap = mongoose.model('Scrap', ScrapSchema);
module.exports = Scrap;