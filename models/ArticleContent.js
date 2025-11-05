const mongoose = require("mongoose");

const ArticleContentSchema = new mongoose.Schema({
    topic: {
        type: String,
        default: null
    },
    industury: {
        type: String,
        default: 'user'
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
const ArticleContent = mongoose.model('ArticleContent', ArticleContentSchema);
module.exports = ArticleContent;