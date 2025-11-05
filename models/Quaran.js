const mongoose = require("mongoose");

const QuaranSchema = new mongoose.Schema({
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
    type: {
        type: String,
        enum: ['arabic', 'english'],
        default: 'english',
    },
}, { timestamps: { createdAt: true, updatedAt: true } });

const Quaran = mongoose.model('Quaran', QuaranSchema);
module.exports = Quaran;