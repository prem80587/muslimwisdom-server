const mongoose = require("mongoose");

const PasswordTokenSchema = new mongoose.Schema({
    userid: {
        type: String,
        default: null
    },
    email: {
        type: String,
        default: null,
    },
    token: {
        type: String,
        default: null,
    },
    created_at: {
        type: Date,
        default: Date.now,
        required: true
    },
    updated_at: {
        type: Date,
        default: Date.now,
        required: true
    }
},
    {
        timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }
    }
);

const PasswordToken = mongoose.model('PasswordToken', PasswordTokenSchema);
module.exports = PasswordToken;