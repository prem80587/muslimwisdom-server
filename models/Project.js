const mongoose = require("mongoose");

const ProjectSchema = new mongoose.Schema({
    title: {
        type: String,
    },
    keyword: {
        type: String,
        lowercase: true,
        default: null,
    },
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },
    type: {
        type: String,
        enum: ['inside', 'outside', 'article', 'doc'],
        default: null
    },
    isDeleted: {
        type: Boolean,
        default: false
    },
    expire: {
        type: Date,
        default: null
    }
},
    {
        timestamps: { createdAt: true, updatedAt: true }
    }
);

const Project = mongoose.model('Project', ProjectSchema);
module.exports = Project;

