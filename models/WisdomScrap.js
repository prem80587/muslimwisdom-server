// WisdomScrap
const mongoose = require("mongoose");

const WisdomScrapSchema = new mongoose.Schema({
    title: {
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
    link: {
        type: String,
        default: null,
    },
    type: {
        type: String,
        enum: ['file', 'link'],
        default: 'file',
    },
    description: {
        type: String,
        default: null,
    },
}, { timestamps: { createdAt: true, updatedAt: true } });

const WisdomScrap = mongoose.model('WisdomScrap', WisdomScrapSchema);
module.exports = WisdomScrap;