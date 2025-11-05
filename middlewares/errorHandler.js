const errorHandler = (err, req, res, next) => {
    console.log(`ErrorHandler:${err}`);
    const status = err.status || 400;
    let errMsg = err || 'Something went wrong';

    if (err.message === 'jwt expired' || err.message === 'invalid signature') {
        res.clearCookie('token')
        return res.status(401).send({ redirect: true, location: '/login' })
    }
    if (err.message === 'jwt malformed' || err.message === 'invalid signature') {
        res.clearCookie('token')
        return res.status(401).send({ redirect: true, location: '/login' })
    }

    if (err.name === 'ValidationError') {
        let ErrMsg = [];
        Object.values(err.errors).forEach((val) => {
            ErrMsg.push(val.message);
        });
        errMsg = ErrMsg[0];
    } else if (err.name === 'SyntaxError') {
        let ErrMsg = ['Network Error!'];
        errMsg = ErrMsg[0];
    } else if (err.code === 11000) {
        let ErrMsg = [];
        ErrMsg.push(`${Object.keys(err.keyValue)[0]} already exists!`);
        errMsg = ErrMsg[0];
    } else {
        errMsg = err.message;
    }
    res.status(status).json({
        success: false,
        error: errMsg
    });
}

module.exports = errorHandler;