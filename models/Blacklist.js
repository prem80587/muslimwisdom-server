const mongoose = require("mongoose");

const BlacklistSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },
    isblacklist: {
        type: Boolean,
        default: false
    },
    token: {
        type: String,
        default: null
    },
}, { timestamps: { createdAt: true, updatedAt: false } });

const Blacklist = mongoose.model('Blacklist', BlacklistSchema);
module.exports = Blacklist;