const mongoose = require("mongoose");

const CategorySchema = new mongoose.Schema({
    name: {
        type: String,
        unique: true,
        required: [true, 'Category Name is must required !']
    },
    keyword: {
        type: String,
        lowercase: true,
        default:null,
    },
    subtitle: {
        type: String,
        lowercase: true,
    },
    component: {
        type: String,
        default: null,
    },
    image: {
        type: String,
        default: null
    },
    slug: {
        type: String,
        lowercase: true,
    },
    category: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Category',
        default: null
    },
    author: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Author',
        default: null,
    },
    tempimage: {
        type: String,
        default: null
    },
    type: {
        type: String,
        enum: ['series', 'videos', 'article', 'topics', 'scholars'],
        default: null,
    },
    status: {
        type: String,
        default: null
    },
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null,
    },
}, { timestamps: { createdAt: true, updatedAt: false } });

const Category = mongoose.model('Category', CategorySchema);
module.exports = Category;