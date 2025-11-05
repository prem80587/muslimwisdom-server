const UserLogin = require("../models/UserLogin");
const User = require("../models/User");
const jwt = require('jsonwebtoken');

const protect = async (req, res, next) => {
    try {
        // const isToken = req.headers['authorization'];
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
        const isLoggedin = await UserLogin.findOne({ user: decoded?.id, logged_out: false, token_deleted: false })

        req.user = user;
        req.user.token = isLoggedin?.token_secret;
        next();
    } catch (err) {
        console.log(`protect:${err}`);
        next(err);
    }
}

module.exports = protect;