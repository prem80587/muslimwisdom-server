// Playlist
const mongoose = require("mongoose");
const PlaylistItemSchema = new mongoose.Schema({
    playlist: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Playlist',
        default: null,
    },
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
    duration: {
        type: String,
        default: null,
    },
    series: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Series',
        default: null,
    },
}, { timestamps: { createdAt: true, updatedAt: true } });

const PlaylistItem = mongoose.model('PlaylistItem', PlaylistItemSchema);
module.exports = PlaylistItem;