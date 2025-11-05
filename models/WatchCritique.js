// WatchCritique

const mongoose = require("mongoose");
const WatchCritiqueSchema = new mongoose.Schema({
    video: {//selected
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Video',
        default: null,
    },
    watchcritique: {//created
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Video',
        default: null,
    },
}, { timestamps: { createdAt: true, updatedAt: true } });

const WatchCritique = mongoose.model('WatchCritique', WatchCritiqueSchema);
module.exports = WatchCritique;