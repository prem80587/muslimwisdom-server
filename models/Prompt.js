const mongoose = require("mongoose");
const PromptSchema = new mongoose.Schema({
    title: {
        type: String,
        default: null,
    },
    keyword: {
        type: String,
        default: null,
        lowercase: true,
    },
    description: {
        type: String,
        default: null,
    },
}, { timestamps: { createdAt: true, updatedAt: true } });

const Prompt = mongoose.model('Prompt', PromptSchema);
module.exports = Prompt;