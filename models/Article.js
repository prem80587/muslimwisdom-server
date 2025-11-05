const mongoose = require("mongoose");
const ArticleSchema = new mongoose.Schema({
    title: {
        type: String,
        unique: true,
        required: [true, 'Title is must required !']
    },
    keyword: {
        type: String,
        lowercase: true,
        default:null,
    },
    description: {
        type: String,
        required: [true, 'Description is must required !']
    },
    thumbnail: {
        type: String,
        default: null,
        required: [true, 'Thumbnail is must required !']
    },
    banner: {
        type: String,
        default: null,
        required: [true, 'Banner is must required !']
    },
    slug: {
        type: String,
        lowercase: true,
    },
    author: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Author',
        default: null,
    },
    category: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Category',
        default: null,
    }
}, { timestamps: { createdAt: true, updatedAt: false } });

const Article = mongoose.model('Article', ArticleSchema);
module.exports = Article;