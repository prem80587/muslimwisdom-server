const mongoose = require("mongoose");

const FileContentSchema = new mongoose.Schema({
    prompt: {
        type: String,
        default: null
    },
    airesponse: {
        type: String,
        default: null
    },
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },
    isDeleted: {
        type: Boolean,
        default: false
    },
},
    {
        timestamps: { createdAt: true, updatedAt: true }
    }
);
const FileContent = mongoose.model('FileContent', FileContentSchema);
module.exports = FileContent;