const SuperAdmin = async (req, res, next) => {
    try {
        if (req.user.role === 'admin' || req.user.role === 'user') {
            return res.status(401).json({
                success: false,
                error: `You does'nt have any permission to access this Action!`
            });
        }
        next();
    } catch (err) {
        next(err);
    }
}

module.exports = SuperAdmin;