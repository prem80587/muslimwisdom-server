// HContent
const mongoose = require("mongoose");

const HContentSchema = new mongoose.Schema({
    thumbnail: {
        type: String,
        required: [true, 'Thumbnail Name is must required!'],
    },
    video: {
        type: String,
        required: [true, 'Video Name is must required!'],
    },
}, { timestamps: { createdAt: true, updatedAt: false } });

const HContent = mongoose.model('HContent', HContentSchema);
module.exports = HContent;