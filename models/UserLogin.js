const mongoose = require("mongoose");

const UserLoginSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },
    logged_out: {
        type: Boolean,
        default: false
    },
    logged_in_at: {
        type: Date,
        default: Date.now()
    },
    logged_out_at: {
        type: Date,
        default: null
    },
    token: {
        type: String,
        default: null
    },
    ip_address: {
        type: String,
        default: null
    },
    device: {
        type: String,
        default: null
    }
}, { timestamps: { createdAt: true, updatedAt: false } });

const UserLogin = mongoose.model('UserLogin', UserLoginSchema);
module.exports = UserLogin;