const Blacklist = require("../models/Blacklist");
const UserLogin = require("../models/UserLogin");
const User = require("../models/User");
const jwt = require('jsonwebtoken')

const protect = async (req, res, next) => {
    try {
        const isToken = req.headers['authorization'];
        if (isToken === undefined || !isToken.startsWith('Bearer')) {
            return res.status(401).json({
                success: false,
                error: 'Unauthorize user'
            });
        }

        const token = req.headers.authorization.split(" ")[1];
        const decoded = jwt.verify(token, process.env.TOKEN_KEY);
        const currentTime = Math.floor(Date.now() / 1000);
        if (decoded.exp < currentTime) {
            return res.status(401).send({ redirect: true, location: '/login', error: 'Token expired' })
        }

        const user = await User.findById(decoded?.id).select('-password');
        if (!user) {
            res.clearCookie('auth');
            return res.status(401).send({ redirect: true, location: '/login', error: 'Token expired' })
        }
        const isblacklist = await Blacklist.findOne({ user: user?._id, token: token, isblacklist: true })

        if (isblacklist) {
            res.clearCookie('auth');
            await UserLogin.updateMany({ user: user._id, token: token }, { logged_out: true, logged_out_at: new Date() }, { new: true })
            await Blacklist.findByIdAndDelete(isblacklist?._id)
            return res.status(401).send({ redirect: true, location: '/login', blacklist: true, error: 'Token expired' })
        }

        req.user = user;
        return next();
    } catch (err) {
        return next(err);
    }
}

module.exports = protect;