const mongoose = require('mongoose');

const EmailVerifySchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },
    otp: {
        type: String,
        required: true,
    },
    isDeleted: {
        type: Boolean,
        default: false
    },
    created_at: {
        type: Date,
        default: Date.now,
    },
    updated_at: {
        type: Date,
        default: null,
    }
})

const EmailVerify = mongoose.model('emailverify', EmailVerifySchema);
module.exports = EmailVerify;