const mongoose = require("mongoose");

const PaymentSchema = new  mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },
    subscriptionid: {
        type: String,
        default: null
    },
    stripe_customer_id:{
        type:String,
        default:null
    },
    packagename: {
        type: String,
        default: null
    },
    amount: {
        type: Number,
        default: null
    },
    currency: {
        type: String,
        default: null
    },
    billingaddress: {
        type: String,
        default: null
    },
    interval: {
        type: String,
        default: null
    },
    product_id: {
        type: String,
        default: null
    },
    price_id: {
        type: String,
        default: null
    },
    status: {
        type: String,
        default: null
    },
    startedAt: {
        type: String,
        default: null
    },
    expiredAt: {
        type: String,
        default: null
    },
    createdAt: {
        type: Date,
        default: Date.now,
        required: true
    },
    updatedAt: {
        type: Date,
        default: Date.now,
        required: true
    }
},
{
    timestamps: { createdAt: 'createdAt', updatedAt: 'updatedAt' }
});

const Payment = mongoose.model('Payment', PaymentSchema);
module.exports = Payment;

