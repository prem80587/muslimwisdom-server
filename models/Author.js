const mongoose = require("mongoose");

const AuthorSchema = new mongoose.Schema({
    name: {
        type: String,
        unique: true,
        required: [true, 'Name is must required !']
    },
    keyword: {
        type: String,
        lowercase: true,
        default:null,
    },
    about: {
        type: String,
        default: null,
    },
    slug: {
        type: String,
        lowercase: true,
        default: null
    },
    isFeatured: {
        type: Boolean,
        default: false
    },
    image: {
        type: String,
        default: null
    },
}, { timestamps: { createdAt: true, updatedAt: false } });

const Author = mongoose.model('Author', AuthorSchema);
module.exports = Author;