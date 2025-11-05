const mongoose = require("mongoose");
const WatchHistorySchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null,
    },
    series: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Series',
        default: null,
    },
    video: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Video',
        default: null,
    },
    duration: {
        type: String,
        default: null,
    },
}, { timestamps: { createdAt: true, updatedAt: true } });

const WatchHistory = mongoose.model('WatchHistory', WatchHistorySchema);
module.exports = WatchHistory;