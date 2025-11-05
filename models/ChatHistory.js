const mongoose = require("mongoose");

const ChatHistorySchema = new mongoose.Schema({
    prompt: {
        type: String,
        default: null
    },
    role: {
        type: String,
        default: 'user'
    },
    airole: {
        type: String,
        default: 'assistant'
    },
    airesponse: {
        type: String,
        default: null
    },
    type: {
        type: String,
        enum: ['inside', 'outside', 'article', 'doc'],
        default: null
    },
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },
    project: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Project',
        default: null
    },
    isDeleted: {
        type: Boolean,
        default: false
    },
    isFavorite: {
        type: Boolean,
        default: false
    },
},
    {
        timestamps: { createdAt: true, updatedAt: true }
    }
);
const ChatHistory = mongoose.model('ChatHistory', ChatHistorySchema);
module.exports = ChatHistory;