// CurrentPlan
const mongoose = require("mongoose");

const CurrentPlanSchema = new  mongoose.Schema({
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
    plankey:{
        type: String,
        default: null,
    },
    startedAt: {
        type: Date,
        default: null
    },
    expiredAt: {
        type: Date,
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

const CurrentPlan = mongoose.model('CurrentPlan', CurrentPlanSchema);
module.exports = CurrentPlan;

