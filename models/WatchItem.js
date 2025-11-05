// WatchItem
const mongoose = require("mongoose");
const WatchItemSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null,
    },
    video: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Video',
        default: null,
    },
    currentduration: {
        type: Number,
        default: 0,
    },
    isCompleted: {
        type: Boolean,
        default: false,
    }
}, { timestamps: { createdAt: true, updatedAt: true } });

const WatchItem = mongoose.model('WatchItem', WatchItemSchema);
module.exports = WatchItem;