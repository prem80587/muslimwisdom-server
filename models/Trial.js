//Trial
const mongoose = require("mongoose");
const TrialSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null,
    },
    isTrial: {
        type: Boolean,
        default: false
    },
    status: {
        type: Number,
        default: 0,
    },
}, { timestamps: { createdAt: true, updatedAt: false } });

const Trial = mongoose.model('Trial', TrialSchema);
module.exports = Trial;