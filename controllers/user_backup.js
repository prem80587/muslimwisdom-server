const { EMAIL_HOST, EMAIL_HOST_PASSWORD } = require('../helper');
const { validationResult } = require('express-validator')
const PasswordToken = require("../models/PasswordToken");
const EmailVerify = require("../models/EmailVerify");
const UserLogin = require("../models/UserLogin");
const nodemailer = require('nodemailer');
const Trial = require("../models/Trial");
const User = require("../models/User");
const customId = require("custom-id");
const jwt = require("jsonwebtoken");
const bcrypt = require('bcryptjs');
const path = require('path');
const ejs = require('ejs');

exports.login = async (req, res, next) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(422).json({ success: false, error: errors.array()[0].msg });
        }

        if (req.body.email === "" || !req.body.email) {
            return res.status(422).json({
                success: false,
                error: 'Email is required!'
            });
        }

        if (req.body.password === "" || !req.body.password) {
            return res.status(422).json({
                success: false,
                error: 'Password is required!'
            });
        }


        const user = await User.findOne({ email: req.body.email, role: 'user' });
        if (!user) {
            return res.status(404).json({
                success: false,
                error: 'User does not exist'
            })
        }
        const existLogin = UserLogin.findOne({ user: user._id, logged_out: false, token_deleted: false });
        if (existLogin) {
            await CustomUserLogout(req, res, next, CustomUserLogout);
            return true;
        }
        let matched = await bcrypt.compare(req.body.password, user.password);
        if (matched === true) {
            if (user.is_email_verified === '0') {
                const otp = Math.floor(Math.random() * 900000);
                req.body.user = user._id;
                req.body.otp = otp;
                await EmailVerify.deleteMany({ user: user._id });

                const isOtp = EmailVerify.create(req.body);
                if (!isOtp) {
                    return res.status(400).json({
                        success: false,
                        status: 'email',
                        email: user.email,
                        error: 'Something went for otp please try again!'
                    });
                }
                emailVerifyMail(user.name, user.email, otp)
                return res.status(400).json({
                    success: false,
                    status: 'email',
                    email: user.email,
                    error: 'Please verify your email!'
                });
            }

            await GenerateLoginToken(req, next, user);
            const token = jwt.sign({ id: user._id, token_secret: token_secret }, process.env.TOKEN_KEY, { expiresIn: '24h' });
            jwt.verify(token, process.env.TOKEN_KEY, function (err, decoded) {
                if (err) {
                    res.status(401).json({
                        success: false,
                        message: err.message
                    });
                } else {
                    return res.cookie('auth', token, {
                        maxAge: 1000 * 60 * 60 * 24,
                        expires: 1000 * 60 * 60 * 24,
                        Domain: process.env.ORIGIN_URL,
                        path: '/',
                        secure: true,
                        httpOnly: false,
                        SameSite: 'none'
                    }).send({
                        success: true,
                        token: token,
                        message: 'Login successfully!'
                    });
                }
            });
        } else {
            return res.status(400).json({
                success: false,
                error: 'Oops! Please check your email and password.'
            })
        }
    } catch (err) {
        next(err)
    }
}

exports.register = async (req, res, next) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(422).json({ success: false, error: errors.array()[0].msg });
        }

        if (req.body.password !== '') {
            const salt = await bcrypt.genSalt(10);
            req.body.password = await bcrypt.hash(req.body.password, salt);
        }
        const user = await User.create(req.body);
        if (!user) {
            return res.status(200).json({
                success: fasle,
                error: `Something went wrong!`
            })
        }

        const otp = Math.floor(100000 + Math.random() * 900000);
        req.body.user = user._id;
        req.body.otp = otp;
        await EmailVerify.deleteMany({ user: user._id });

        const isOtp = EmailVerify.create(req.body);
        if (!isOtp) {
            return res.status(400).json({
                success: false,
                status: 'email',
                email: user.email,
                error: 'Something went for otp please try again!'
            });
        }
        emailVerifyMail(user.firstname, user.email, otp)
        return res.status(200).json({
            success: true,
            status: 'email',
            email: user.email,
            msg: 'Please verify your email!'
        });
    } catch (err) {
        next(err);
    }
}

exports.ResendVerifyEmail = async (req, res, next) => {
    try {
        if (!req.body.email || req.body.email === '') {
            return res.status(422).json({
                success: false,
                error: 'User email is required!'
            });
        }

        const user = await User.findOne({ email: req.body.email, is_email_verified: '0' })
        if (!user) {
            return res.status(404).json({
                success: false,
                error: 'User does not exist!'
            });
        }
        const otp = Math.floor(100000 + Math.random() * 900000);
        req.body.user = user._id;
        req.body.otp = otp;
        await EmailVerify.deleteMany({ user: user._id });

        const isOtp = EmailVerify.create(req.body);
        if (!isOtp) {
            return res.status(400).json({
                success: false,
                status: 'email',
                email: user.email,
                error: 'Something went for otp please try again!'
            });
        }
        emailVerifyMail(user.firstname, user.email, otp)
        return res.status(200).json({
            success: true,
            status: 'email',
            email: user.email,
            msg: 'Please verify your email!'
        });
    } catch (err) {
        return next(err)
    }
}

exports.GoogleSignup = async (req, res, next) => {
    try {
        if (req.body.name) {
            const salt = await bcrypt.genSalt(10);
            const hashed = await bcrypt.hash('General@123..', salt);
            const googleUser = {
                role: 'user',
                password: hashed,
                login_type: 'google',
                email: req.body.email,
                image: req.body.picture,
                lastname: req.body.name.split(' ')[1],
                firstname: req.body.name.split(' ')[0],
                is_email_verified: req.body.email_verified === true ? '1' : '0',
            };

            const userExist = await User.findOne({ email: req.body.email }).select('-password');
            if (userExist) {
                const token = jwt.sign({ id: userExist._id }, process.env.TOKEN_KEY, { expiresIn: '24h' });
                jwt.verify(token, process.env.TOKEN_KEY, function (err, decoded) {
                    if (err) {
                        res.status(401).json({
                            success: false,
                            message: err.message
                        });
                    } else {
                        res.cookie('auth', token, {
                            maxAge: 1000 * 60 * 60 * 24,
                            expires: 1000 * 60 * 60 * 24,
                            Domain: process.env.ORIGIN_URL,
                            path: '/',
                            secure: true,
                            httpOnly: false,
                            SameSite: 'none'
                        }).send({
                            success: true,
                            token: token,
                            user: userExist,
                            role: userExist.role,
                            message: 'Login Successful!'
                        });
                    }
                });
            } else {
                const user = await User.create(googleUser);
                if (user) {
                    // sendMail(user.email, `Welcome to Alta's community!`, user.name, 'WelcomeMail.ejs', null);
                    const token = jwt.sign({ id: user._id }, process.env.TOKEN_KEY, { expiresIn: '24h' });
                    jwt.verify(token, process.env.TOKEN_KEY, function (err, decoded) {
                        if (err) {
                            res.status(401).json({
                                success: false,
                                message: err.message
                            });
                        } else {
                            res.cookie('auth', token, {
                                maxAge: 1000 * 60 * 60 * 24,
                                expires: 1000 * 60 * 60 * 24,
                                Domain: process.env.ORIGIN_URL,
                                path: '/',
                                secure: true,
                                httpOnly: false,
                                SameSite: 'none'
                            }).send({
                                success: true,
                                token: token,
                                role: user.role,
                                authuser: user,
                                user: user,
                                message: 'Signup successfully!'
                            });
                        }
                    });
                }
            }
        }
    } catch (err) {
        next(err)
    }
}

exports.UserLogout = async (req, res, next) => {
    try {
        await UserLogin.updateMany({ user: req.user?._id, token_secret: req.user.token }, { logged_out: true, token_deleted: true, logged_out_at: new Date() }, { new: true })
        res.clearCookie('auth');
        return res.status(200).json({ success: true, redirect: '/login' });
    } catch (error) {
        next(error);
    }
}

const CustomUserLogout = async (req, res, next, user) => {
    try {
        console.log('custom login')
        await UserLogin.updateMany({ user: user?._id }, { logged_out: true, token_deleted: true, logged_out_at: new Date() }, { new: true })
        res.clearCookie('auth');
        return res.status(200).json({ success: true, redirect: '/login' });
    } catch (error) {
        next(error);
    }
}

const emailVerifyMail = (name, email, otp) => {
    // const transport = nodemailer.createTransport({
    //     host: 'smtp.hostinger.com',
    //     secure: true,
    //     secureConnection: false,
    //     port: 465,
    //     debug: true,
    //     auth: {
    //         user: `${EMAIL_HOST}`,
    //         pass: `${EMAIL_HOST_PASSWORD}`,
    //     },
    // });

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

    const templatePath = path.join(__dirname, '..', 'view', 'VerifyEmail.ejs');
    ejs.renderFile(templatePath, { name, email, otp }, (err, data) => {
        if (err) {
            console.log(err)
        } else {
            const mailOptions = {
                from: '"Muslim Wisdom"',
                to: email,
                subject: `Muslim Wisdom Email Verification Code`,
                html: data
            }

            transport.sendMail(mailOptions, (error, info) => {
                if (error) {
                    console.log(error)
                }
            });
        }
    });
}

exports.VerifyUserEmail = async (req, res, next) => {
    try {
        const user = await User.findOne({ email: req.body.email });
        if (!user) {
            return res.status(400).json({
                success: false,
                error: 'User does not exist!'
            })
        }

        const isOtp = await EmailVerify.find({ user: user._id }).sort({ created_at: -1 }).limit(1);
        if (isOtp.length === 0) {
            return res.status(400).json({
                success: false,
                error: 'Something went wrong about otp!'
            })
        }

        if (isOtp[0].otp !== req.body.otp) {
            return res.status(400).json({
                success: false,
                error: 'Invalid OTP !'
            })
        }

        const updateUser = await User.updateOne({ email: req.body.email }, { is_email_verified: 1 }, { new: true });

        if (!updateUser) {
            return res.status(400).json({
                success: false,
                error: 'Unable to verify email!'
            })
        }

        await EmailVerify.deleteMany({ user: user._id });
        let matched = await bcrypt.compare(req.body.password, user.password);

        if (matched === true) {
            const expiresIn = '24h';
            const Nuser = await User.findById(user._id).select('-password');
            const token = jwt.sign({ id: user._id }, process.env.TOKEN_KEY, { expiresIn: expiresIn });
            jwt.verify(token, process.env.TOKEN_KEY, function (err, decoded) {
                if (err) {
                    res.status(401).json({
                        success: false,
                        message: err.message
                    });
                } else {
                    return res.cookie('auth', token, {
                        maxAge: 1000 * 60 * 60 * 24,
                        expires: 1000 * 60 * 60 * 24,
                        Domain: process.env.ORIGIN_URL,
                        path: '/',
                        secure: true,
                        httpOnly: false,
                        SameSite: 'none'
                    }).send({
                        success: true,
                        token: token,
                        role: user.role,
                        user: Nuser,
                        message: 'Login Successful!'
                    });
                }
            });
        } else {
            return res.status(400).json({
                success: false,
                error: 'Invalid password!'
            })
        }
    } catch (err) {
        next(err);
    }
}

exports.SendForgotPasswordLink = async (req, res, next) => {
    try {
        if (req.body.email === "") {
            return res.status(422).json({
                success: false,
                error: 'Email is required !'
            })
        }

        const user = await User.findOne({ email: req.body.email });
        if (!user) {
            return res.status(400).json({
                success: false,
                error: 'User does not exist!'
            })
        } else {
            const expiresIn = '24h';
            const token = jwt.sign({ id: user._id }, process.env.TOKEN_KEY, { expiresIn: expiresIn });

            req.body.userid = user._id;
            req.body.email = user.email;
            req.body.token = token;
            await PasswordToken.create(req.body);

            const link = `${process.env.ORIGIN_URL}/reset-password?token=${token}`;
            SendMail(user.email, `Muslim Wiscom Password Reset Request!`, user.name, 'ForgotPassword.ejs', link);
            return res.status(200).json({
                success: true,
                message: 'Please check your email!'
            })
        }
    } catch (err) {
        next(err);
    }
}

exports.ResetPassword = async (req, res, next) => {
    try {
        if (req.body.password === "") {
            return res.status(400).json({
                success: false,
                error: 'Password is required !'
            })
        }
        if (req.body.confirmpassword === "") {
            return res.status(400).json({
                success: false,
                error: 'Confirm password is required !'
            })
        }
        if (req.body.confirmpassword !== req.body.password) {
            return res.status(400).json({
                success: false,
                error: 'Password & confirm password does not match!'
            })
        }

        jwt.verify(req.body.token, process.env.TOKEN_KEY, async function (err, decoded) {
            if (err) {
                res.status(401).json({
                    success: false,
                    message: err.message
                });
            } else {
                const user = await User.findById(decoded.id);
                if (!user) {
                    return res.status(400).json({
                        success: false,
                        error: 'User does not exist!'
                    })
                }
                const salt = await bcrypt.genSalt(10);
                req.body.password = await bcrypt.hash(req.body.password, salt);
                const updated = await User.findOneAndUpdate({ _id: user._id }, req.body, { new: true });

                if (!updated) {
                    return res.status(400).json({
                        success: false,
                        error: 'Something went wrong , Please try again !'
                    })
                }

                await PasswordToken.deleteMany({ email: user.email });
                SendMail(user.email, `Your Password Has Been Updated.`, user.name, 'ResetPassword.ejs', null);
                return res.status(200).json({
                    success: true,
                    message: 'Password updated successfully!'
                })

            }
        });
    } catch (err) {
        next(err);
    }
}

const SendMail = async (receiver, subject, name, template, link) => {
    // console.log(EMAIL_HOST_PASSWORD)
    // const transport = nodemailer.createTransport({
    //     host: 'smtp.hostinger.com',
    //     secure: true,
    //     secureConnection: false,
    //     port: 465,
    //     debug: true,
    //     auth: {
    //         user: `${EMAIL_HOST}`,
    //         pass: `${EMAIL_HOST_PASSWORD}`,
    //     },
    // });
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

    const templatePath = path.join(__dirname, '..', 'view', template);
    ejs.renderFile(templatePath, { receiver, subject, name, link }, (err, data) => {
        if (err) {
            console.log(err);
        } else {
            const mailOptions = {
                from: '"Muslim Wisdom"',
                to: receiver,
                subject: subject,
                html: data
            };

            transport.sendMail(mailOptions, (error, info) => {
                if (error) {
                    console.log(error);
                }
            });
        }
    });
    return true;
}

exports.UserContactMail = async (req, res, next) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(422).json({ success: false, error: errors.array()[0].msg });
        }
        const { name, email, subject, message, link } = req.body;
        const systemSubject = 'Enquiry Form';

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

        if (req.files) {
            const file_extension = path.extname(req.files.file.name);
            const checkFileTypes = ['.png', '.jpeg', '.jpg', '.doc', '.docx'];
            if (!checkFileTypes.includes(file_extension)) {
                return res.status(422).json({ success: false, error: 'Invalid file format!' })
            }

            const name = req.body.name;
            const filename = req.files.file.name;

            const templatePath = path.join(__dirname, '..', 'view', 'ContactMail.ejs');
            ejs.renderFile(templatePath, { email, systemSubject, subject, name, message, link }, (err, data) => {
                if (err) {
                    return next(err);
                } else {
                    const mailOptions = {
                        from: email,
                        to: `${EMAIL_HOST}`,
                        subject: systemSubject,
                        html: data,
                        attachments: [{
                            filename: `${filename}`,
                            content: req.files.file.data
                        }]
                    };

                    transport.sendMail(mailOptions, (error, info) => {
                        if (error) {
                            return next(error);
                        }
                        res.status(200).json({
                            success: true,
                            msg: 'Mail sent!'
                        });
                    });
                }
            });
        } else {
            const templatePath = path.join(__dirname, '..', 'view', 'ContactMail.ejs');
            ejs.renderFile(templatePath, { email, systemSubject, subject, name, message, link }, (err, data) => {
                if (err) {
                    return next(err);
                } else {
                    const mailOptions = {
                        from: email,
                        to: `${EMAIL_HOST}`,
                        subject: systemSubject,
                        html: data
                    };

                    transport.sendMail(mailOptions, (error, info) => {
                        if (error) {
                            return next(error);
                        }
                        res.status(200).json({
                            success: true,
                            msg: 'Mail sent!'
                        });
                    });
                }
            });
        }

    } catch (err) {
        return next(err)
    }
}

exports.CheckUserTrial = async (req, res, next) => {
    try {
        const trial = await Trial.findOne({ user: req.user._id });
        return res.status(200).json({
            success: true,
            data: trial
        })
    } catch (err) {
        return next(err);
    }
}

exports.UserReportMail = async (req, res, next) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(422).json({ success: false, error: errors.array()[0].msg });
        }
        const { name, email, message } = req.body;
        const systemSubject = 'Report bug/suggest improvement';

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

        if (req.files) {
            const file_extension = path.extname(req.files.file.name);
            const checkFileTypes = ['.png', '.jpeg', '.jpg', '.mp4'];
            if (!checkFileTypes.includes(file_extension)) {
                return res.status(422).json({ success: false, error: 'Invalid file format!' })
            }

            const name = req.body.name;
            const filename = req.files.file.name;

            const templatePath = path.join(__dirname, '..', 'view', 'ReportMail.ejs');
            ejs.renderFile(templatePath, { email, systemSubject, name, message }, (err, data) => {
                if (err) {
                    return next(err);
                } else {
                    const mailOptions = {
                        from: email,
                        to: `${EMAIL_HOST}`,
                        subject: systemSubject,
                        html: data,
                        attachments: [{
                            filename: `${filename}`,
                            content: req.files.file.data
                        }]
                    };

                    transport.sendMail(mailOptions, (error, info) => {
                        if (error) {
                            return next(error);
                        }
                        res.status(200).json({
                            success: true,
                            msg: 'Mail sent!'
                        });
                    });
                }
            });
        } else {
            const templatePath = path.join(__dirname, '..', 'view', 'ContactMail.ejs');
            ejs.renderFile(templatePath, { email, systemSubject, subject, name, message, link }, (err, data) => {
                if (err) {
                    return next(err);
                } else {
                    const mailOptions = {
                        from: email,
                        to: `${EMAIL_HOST}`,
                        subject: systemSubject,
                        html: data
                    };

                    transport.sendMail(mailOptions, (error, info) => {
                        if (error) {
                            return next(error);
                        }
                        res.status(200).json({
                            success: true,
                            msg: 'Mail sent!'
                        });
                    });
                }
            });
        }

    } catch (err) {
        return next(err)
    }
}

const GenerateLoginToken = async (req, next, user) => {
    try {
        const token_id = await customId({
            user: user?._id,
            date: Date.now(),
            randomLength: 4,
            lowerCase: true
        });

        const ip = (req.headers['x-forwarded-for'] || '').split(',').pop().trim() ||
            req.connection.remoteAddress ||
            req.socket.remoteAddress ||
            req.connection.socket.remoteAddress;

        const user_logins = await UserLogin.find({ where: { user_id: user?._id, token_deleted: false, ip_address: ip, device: req.headers["user-agent"] } });
        user_logins.forEach(async (login) => {
            if (login) {
                login.logged_out = true;
                login.token_deleted = true;
                login.logged_out_at = Date.now();
                await login.save()
            }
        });

        const token_secret = await customId({
            token_secret: ip,
            date: Date.now(),
            randomLength: 8
        });
        const token = await UserLogin.create({
            ip_address: ip,
            user: user?._id,
            token_id: token_id,
            token_secret: token_secret,
            device: req.headers["user-agent"]
        });
        return token_secret;
    } catch (err) {
        return next(err)
    }
}