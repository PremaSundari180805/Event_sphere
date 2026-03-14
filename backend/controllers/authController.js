const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const sendTokenResponse = (user, statusCode, res) => {
    const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRE
    });

    res.status(statusCode).json({
        success: true,
        token,
        user: {
            id: user.id,
            _id: user.id,
            name: user.name,
            email: user.email,
            role: user.role
        }
    });
};

exports.register = async (req, res, next) => {
    try {
        const { name, email, password, role, phone } = req.body;

        let user = await User.findOne({ where: { email } });
        if (user) {
            return res.status(400).json({ success: false, error: 'User already exists' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const finalRole = ['customer', 'organizer'].includes(role) ? role : 'customer';

        user = await User.create({
            name,
            email,
            password: hashedPassword,
            role: finalRole,
            phone
        });

        sendTokenResponse(user, 201, res);
    } catch (err) {
        next(err);
    }
};

exports.login = async (req, res, next) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ success: false, error: 'Please provide an email and password' });
        }

        const user = await User.unscoped().findOne({ where: { email } });
        if (!user) {
            return res.status(401).json({ success: false, error: 'Invalid credentials' });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({ success: false, error: 'Invalid credentials' });
        }

        if (user.isBlocked) {
            return res.status(403).json({ success: false, error: 'User is blocked' });
        }

        sendTokenResponse(user, 200, res);
    } catch (err) {
        next(err);
    }
};

exports.getMe = async (req, res, next) => {
    try {
        const user = await User.findByPk(req.user.id);
        res.status(200).json({
            success: true,
            data: user
        });
    } catch (err) {
        next(err);
    }
};

exports.updateMe = async (req, res, next) => {
    try {
        const allowedFields = ['name', 'phone', 'profileImage'];
        const updates = {};

        allowedFields.forEach((field) => {
            if (typeof req.body[field] !== 'undefined') {
                updates[field] = req.body[field];
            }
        });

        const user = await User.findByPk(req.user.id);
        if (!user) {
            return res.status(404).json({ success: false, error: 'User not found' });
        }

        await user.update(updates);

        res.status(200).json({
            success: true,
            data: user
        });
    } catch (err) {
        next(err);
    }
};
