const mongoose = require("mongoose");

const TourSchema = new mongoose.Schema({
    tour: {
        type: Number,
        default: 0,
    },
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },
    isCompleted: {
        type: Boolean,
        default: false
    },
    createdAt: {
        type: Date,
        default: Date.now
    },
    updatedAt: {
        type: Date,
        default: null
    }
});

const Tour = mongoose.model('Tour', TourSchema);
module.exports = Tour;