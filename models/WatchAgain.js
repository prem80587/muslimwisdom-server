const mongoose = require("mongoose");
const WatchAgainSchema = new mongoose.Schema({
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
    }
}, { timestamps: { createdAt: true, updatedAt: true } });

const WatchAgain = mongoose.model('WatchAgain', WatchAgainSchema);
module.exports = WatchAgain;