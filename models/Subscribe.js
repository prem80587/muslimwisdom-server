const mongoose = require("mongoose");
const SubscribeSchema = new mongoose.Schema({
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
    status: {
        type: Number,
        default: null,
    },
}, { timestamps: { createdAt: true, updatedAt: true } });

const Subscribe = mongoose.model('Subscribe', SubscribeSchema);
module.exports = Subscribe;