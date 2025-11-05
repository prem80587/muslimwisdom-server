const mongoose = require("mongoose");
const PlanSchema = new mongoose.Schema({
    title: {
        type: String,
        default:null,
    },
    price: {
        type: Number,
        default:null,
    },
    trialtext: {
        type: String,
        default:null,
    },
    description: {
        type: String,
        default: null,
    },
    livekey: {
        type: String,
        default: null,
    },
    testkey: {
        type: String,
        default: null,
    },
    type:{
        type: String,
        enum: ['monthly', 'semianual', 'yearly', null],
        default: null,
    },
    plankey:{
        type: String,
        default: null,
    }
}, { timestamps: { createdAt: true, updatedAt: false } });

const Plan = mongoose.model('Plan', PlanSchema);
module.exports = Plan;