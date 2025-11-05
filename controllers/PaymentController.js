const { EMAIL_HOST, EMAIL_HOST_PASSWORD } = require('../helper');
const stripe = require("stripe")(process.env.STRIPE_KEY);
const CurrentPlan = require('../models/CurrentPlan')
const Payment = require('../models/Payment')
const nodemailer = require('nodemailer')
const Trial = require('../models/Trial')
const Plan = require('../models/Plan')
const User = require('../models/User')
const mongoose = require('mongoose')
const moment = require("moment")
const path = require("path")
const ejs = require('ejs')

exports.CreatePayment = async (req, res, next) => {
    try {
        const user = await User.findById(req.user._id);
        if (!user) {
            return res.status(404).json({
                success: false,
                error: `User does not exist!`
            });
        }

        const plan = await Plan.findById(req.body.id);
        if (!plan) {
            return res.status(404).json({
                success: false,
                error: `Plan does not exist!`
            });
        }

        const trial = await Trial.findOne({ user: new mongoose.Types.ObjectId(req.user._id), isTrial: true });
        if (!trial) {
            let customer;
            if (user.stripe_customer_id == null) {
                customer = await stripe.customers.create({
                    email: user.email,
                    name: `${user.firstname} ${user.lastname}`,
                });
                customer = customer.id
            } else {
                customer = user.stripe_customer_id
            }
            const session = await stripe.checkout.sessions.create({
                mode: 'subscription',
                customer: customer,
                line_items: [
                    {
                        price: process.env.ENV_MODE === 'development' ? plan?.testkey : plan?.livekey,
                        quantity: 1
                    },
                ],
                allow_promotion_codes: true,
                subscription_data: { trial_period_days: 3 },
                success_url: `${process.env.ORIGIN_URL}/payment-success?session_id={CHECKOUT_SESSION_ID}`,
                cancel_url: `${process.env.ORIGIN_URL}/membership`,
                payment_method_collection: 'if_required',
            });
            return res.status(200).json({
                success: true,
                data: session,
                message: `Payment saved successfully!`
            });
        } else {
            let customer;
            if (user.stripe_customer_id == null) {
                customer = await stripe.customers.create({
                    email: user.email,
                    name: `${user.firstname} ${user.lastname}`,
                });
                customer = customer.id
            } else {
                customer = user.stripe_customer_id
            }
            const session = await stripe.checkout.sessions.create({
                mode: 'subscription',
                customer: customer,
                line_items: [
                    {
                        price: process.env.ENV_MODE === 'development' ? plan?.testkey : plan?.livekey,
                        quantity: 1
                    },
                ],
                allow_promotion_codes: true,
                success_url: `${process.env.ORIGIN_URL}/payment-success?session_id={CHECKOUT_SESSION_ID}`,
                cancel_url: `${process.env.ORIGIN_URL}/membership`,
                payment_method_collection: 'if_required',
            });
            return res.status(200).json({
                success: true,
                data: session,
                msg: `Payment saved successfully!`
            });
        }
    } catch (err) {
        next(err);
    }
}

exports.UpgradeSubscription = async (req, res, next) => {
    try {
        const user = await User.findById(req.user._id);
        if (!user) {
            return res.status(404).json({
                success: false,
                error: `User does not exist!`
            });
        }

        const currentplan = await CurrentPlan.findOne({ user: user._id })
        const plan = await Plan.findById(req.body.id);
        const subscription = await stripe.subscriptions.retrieve(currentplan.subscriptionid);
        const existingsub = subscription.items.data[0]
        const updatedsubscription = await stripe.subscriptions.update(
            existingsub?.subscription,
            {
                items:
                    [
                        {
                            id: existingsub?.id,
                            deleted: true
                        },
                        {
                            price: process.env.ENV_MODE === 'development' ? plan?.testkey : plan?.livekey
                        },
                    ]
            }
        );
        await savePayment(req, res, next, updatedsubscription)
        // console.log(updatedsubscription)
        return res.status(200).json({
            success: true,
            message: `You are all set!`
        });
    } catch (err) {
        return next(err);
    }
}

exports.paymentLinkSuccess = async (req, res, next) => {
    try {
        let session_id = req.body.payment_intent;
        const checkoutSession = await stripe.checkout.sessions.retrieve(session_id);
        const subscription = await stripe.subscriptions.retrieve(checkoutSession.subscription);
        // console.log('subscription', subscription)
        return res.status(200).json({
            success: true,
            msg: `Payment saved successfully!`
        });
    } catch (err) {
        next(err);
    }
}

const savePayment = async (req, res, next, subscription) => {
    try {
        if (!subscription.customer) {
            return res.status(500).json({
                success: false,
                error: `Something went wrong!`
            });
        }

        const user = await User.findOne({ stripe_customer_id: subscription.customer })
        if (subscription.status === 'trialing') {
            const trial = await Trial.findOne({ user: user?._id, isTrial: true });
            if (!trial) {
                await Trial.create({ status: 1, isTrial: true, user: user?._id })
            }
        }

        let plan;
        if (process.env.ENV_MODE === 'development') {
            plan = await Plan.findOne({ testkey: subscription?.plan?.id });
        } else {
            plan = await Plan.findOne({ livekey: subscription?.plan?.id });
        }

        const enddate = moment.utc(subscription.current_period_end * 1000).format('YYYY-MM-DDTHH:mm:ss.SSSZ')
        const startdate = moment.utc(subscription.current_period_start * 1000).format('YYYY-MM-DDTHH:mm:ss.SSSZ')

        const paymentdata = {
            'user': user._id,
            'packagename': plan.title,
            'status': subscription.status,
            'price_id': subscription.plan.id,
            'subscriptionid': subscription.id,
            'currency': subscription.currency,
            'interval': subscription.plan.interval,
            'product_id': subscription.plan.product,
            'amount': subscription.plan.amount / 100,
            'stripe_customer_id': subscription.customer,
            'expiredAt': subscription.current_period_end,
            'startedAt': subscription.current_period_start,
        }

        const isPayment = await Payment.find({ user: user._id }).sort({ _id: -1 }).limit(1);
        if (isPayment?.length) {
            await Payment.updateOne({ _id: isPayment[0]?._id }, { status: 'expired' }, { new: true })
        }
        const payment = await Payment.create(paymentdata);
        await CurrentPlan.deleteOne({ user: user._id });
        if (subscription.status === 'trialing' || subscription.status === 'active' || subscription.status === 'canceled') {
            const currentplan = await CurrentPlan.create({
                'user': user._id,
                'expiredAt': enddate,
                'plankey': plan.plankey,
                'startedAt': startdate,
                'status': subscription.status,
                'packagename': plan.title,
                'price_id': subscription.plan.id,
                'subscriptionid': subscription.id,
                'currency': subscription.currency,
                'interval': subscription.plan.interval,
                'product_id': subscription.plan.product,
                'amount': subscription.plan.amount / 100,
                'stripe_customer_id': subscription.customer,
            });

            await User.findByIdAndUpdate(user._id, {
                total_words: 0,
                plan: plan.title,
                expiredplan: enddate,
                status: subscription.status,
                currentplan: currentplan?._id,
                stripe_customer_id: subscription.customer
            }, { new: true });
        } else {
            await User.findByIdAndUpdate(user._id, {
                total_words: 0,
                plan: 'Free',
                expiredplan: null,
                status: 'free',
                currentplan: null,
                stripe_customer_id: subscription.customer
            }, { new: true });
        }
        if (payment) {
            const amount = subscription.plan.amount / 100;
            const paymentStatus = subscription.status;
            const subject = `Upgrade to ${plan.title} Plan - Thank You!`;
            const template = 'UpgradePlanMail.ejs';
            if (subscription.status === 'trialing' || subscription.status === 'active') {
                sendMailpayment(user.email, subject, user.name, amount, paymentStatus, template, plan.title);
            }
        }
        return true;
    } catch (err) {
        next(err);
    }
}

exports.CancelSubscription = async (req, res, next) => {
    try {
        const subscription = await stripe.subscriptions.cancel(req.params.id);
        await Plan.updateOne({ subscriptionid: req.params.id }, { $set: { status: subscription.status } });
        const payment = await Payment.find({ user: req.user._id }).sort({ _id: -1 }).limit(1);
        await Payment.updateOne({ _id: payment[0]?._id }, { status: subscription.status }, { new: true })
        await CurrentPlan.updateOne({ subscriptionid: req.params.id }, { $set: { status: subscription.status } });
        if (req?.user?.status === 'trialing') {
            await User.findByIdAndUpdate(req.user._id, { status: 'free' })
        }
        const user = await User.findById(req.user._id).populate('currentplan');

        const paymentStatus = subscription.status;
        const subject = `Subscription Cancellation Confirmation.`;
        sendMailpayment(user.email, subject, user.name, 0, paymentStatus, 'CancelSubscriptionMail.ejs', null);
        return res.status(200).json({
            data: user,
            success: true,
            msg: "Subscription canceled!",
        })
    } catch (err) {
        next(err);
    }
}

exports.WebHooks = async (request, response, next) => {
    const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;
    const sig = request.headers['stripe-signature'];
    let event;

    try {
        event = stripe.webhooks.constructEvent(request.body, sig, endpointSecret);
    } catch (err) {
        console.log(`Webhook Error: ${err.message}`);
    }

    if (event.type === 'customer.created') {
        const customerCreated = event.data.object;
        if (customerCreated?.email) {
            await User.updateOne({ email: customerCreated?.email }, { stripe_customer_id: customerCreated?.id }, { new: true })
        }
    }
    switch (event.type) {
        case 'customer.subscription.created':
            const customerSubscriptionCreated = event.data.object;
            savePayment(request, response, next, customerSubscriptionCreated)
            break;
        case 'customer.subscription.deleted':
            const customerSubscriptionDeleted = event.data.object;
            savePayment(request, response, next, customerSubscriptionDeleted)
            console.log('customerSubscriptionDeleted', customerSubscriptionDeleted)
            break;
        case 'customer.subscription.paused':
            const customerSubscriptionPaused = event.data.object;
            savePayment(request, response, next, customerSubscriptionPaused)
            console.log('customerSubscriptionPaused', customerSubscriptionPaused)
            break;
        case 'customer.subscription.pending_update_applied':
            const customerSubscriptionPendUpAP = event.data.object;
            savePayment(request, response, next, customerSubscriptionPendUpAP)
            console.log('customerSubscriptionPendUpAP', customerSubscriptionPendUpAP)
            break;
        case 'customer.subscription.pending_update_expired':
            const customerSubscriptionPendUpEX = event.data.object;
            savePayment(request, response, next, customerSubscriptionPendUpEX)
            console.log('customerSubscriptionPendUpEX', customerSubscriptionPendUpEX)
            break;
        case 'customer.subscription.resumed':
            const customerSubscriptionResumed = event.data.object;
            savePayment(request, response, next, customerSubscriptionResumed)
            console.log('customerSubscriptionResumed', customerSubscriptionResumed)
            break;
        case 'customer.subscription.trial_will_end':
            const customerSubscriptionWillEnd = event.data.object;
            savePayment(request, response, next, customerSubscriptionWillEnd)
            console.log('customerSubscriptionWillEnd', customerSubscriptionWillEnd)
            break;
        case 'customer.subscription.updated':
            const customerSubscriptionUpdated = event.data.object;
            savePayment(request, response, next, customerSubscriptionUpdated)
            console.log('customerSubscriptionUpdated', customerSubscriptionUpdated)
            break;
        case 'charge.failed':
            const chargeFailed = event.data.object;
            // console.log('chargeFailed', chargeFailed)
            break;
        case 'charge.pending':
            const chargePending = event.data.object;
            // console.log('chargePending', chargePending)
            break;
        case 'charge.refunded':
            const chargeRefunded = event.data.object;
            // console.log('chargeRefunded', chargeRefunded)
            break;
        case 'charge.succeeded':
            const chargeSucceeded = event.data.object;
            // console.log('chargeSucceeded', chargeSucceeded)
            break;
        case 'invoice.created':
            const invoiceCreated = event.data.object;
            // console.log('invoiceCreated', invoiceCreated)
            break;
        case 'invoice.finalization_failed':
            const invoiceFinalizationFailed = event.data.object;
            // console.log('invoiceFinalizationFailed', invoiceFinalizationFailed)
            break;
        case 'invoice.finalized':
            const invoiceFinalized = event.data.object;
            // console.log('invoiceFinalized', invoiceFinalized)
            break;
        case 'payment_intent.succeeded':
            const paymentIntentSucceeded = event.data.object;
            console.log('paymentIntentSucceeded', paymentIntentSucceeded)
            break;
        default:
            console.log(`Unhandled event type ${event.type}`);
    }
    return response.json({ received: true });
}

const sendMailpayment = async (receiver, subject, name, amount, status, templatename, planname) => {
    const transport = nodemailer.createTransport({
        service: 'gmail',
        host: '127.0.0.1',
        port: 587,
        secure: false,
        auth: {
            user: `${EMAIL_HOST}`,
            pass: `${EMAIL_HOST_PASSWORD}`
        }
    })

    const templatePath = path.join(__dirname, '..', 'view', `${templatename}`);
    ejs.renderFile(templatePath, { receiver, name, amount, status, planname }, (err, data) => {
        if (err) {
            console.log(err);
        } else {
            var mailOptions = {
                from: '"Muslim Wisdom"',
                to: receiver,
                subject: subject,
                html: data
            };

            transport.sendMail(mailOptions, (error, info) => {
                if (error) { console.log(error) }
            });
        }
    });
    return true;
}

const subscriptions = async () => {
    // const subscription = await stripe.subscriptions.list({ customer: 'cus_PpGXYef7O66UZ4' })
    const user = await User.findOne({ stripe_customer_id: 'cus_PqoBgUTU4ZkK50' })
    const currentplan = await CurrentPlan.findOne({ user: user._id })
    // console.log(currentplan)
    const subscription = await stripe.subscriptions.retrieve(currentplan.subscriptionid);
    const existingsub = subscription.items.data[0]
    const updatedsubscription = await stripe.subscriptions.update
        (
            existingsub?.subscription,
            {
                items
                    : [
                        {
                            id
                                : existingsub?.id,
                            price
                                : 'price_1Owj4ZDK72gPeweTD0kuEnHh',
                        },
                    ],
            }
        );
    console.log(updatedsubscription)
};

// subscriptions()