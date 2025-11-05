const mongoose = require("mongoose");

const UserSchema = new mongoose.Schema({
    firstname: {
        type: String,
        lowercase: true,
        required: [true, 'First Name is must required !']
    },
    lastname: {
        type: String,
        lowercase: true,
        required: [true, 'Last Name is must required !']
    },
    email: {
        type: String,
        unique: true,
        lowercase: true,
        required: [true, 'Email is must required !']
    },
    password: {
        type: String,
        required: [true, 'Password is must required !']
    },
    image: {
        type: String,
        default: null
    },
    role: {
        type: String,
        enum: ['admin', 'user', 'superadmin'],
        default: 'user'
    },
    where: {
        type: String,
        default: null
    },
    total_words: {
        type: Number,
        default: 0
    },
    is_email_verified: {
        type: String,
        enum: ['0', '1'],
        default: '0',
        required: true
    },
    login_type: {
        type: String,
        enum: ['google', 'system'],
        default: 'system',
    },
    status: {
        type: String,
        enum: ['free', 'active', 'canceled', 'expired', 'trialing'],
        default: 'free'
    },
    expiredplan: {
        type: Date,
        default: null
    },
    plan: {
        type: String,
        default: null
    },
    stripe_customer_id: {
        type: String,
        default: null
    },
    currentplan: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'CurrentPlan',
        default: null
    },
}, { timestamps: { createdAt: true, updatedAt: false } });

const User = mongoose.model('User', UserSchema);
module.exports = User;