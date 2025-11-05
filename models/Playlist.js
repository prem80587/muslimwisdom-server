// Playlist
const mongoose = require("mongoose");
const PlaylistSchema = new mongoose.Schema({
    title: {
        type: String,
        unique: true,
        lowercase: true,
        required: [true, 'Category Name is must required !']
    },
    keyword: {
        type: String,
        lowercase: true,
        default:null,
    },
    slug: {
        type: String,
        lowercase: true,
    },
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null,
    },
}, { timestamps: { createdAt: true, updatedAt: true } });

const Playlist = mongoose.model('Playlist', PlaylistSchema);
module.exports = Playlist;