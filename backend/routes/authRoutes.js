const express = require('express');
const { register, login, getMe, updateMe } = require('../controllers/authController');
const { body } = require('express-validator');
const { validate } = require('../middleware/validationMiddleware');

const router = express.Router();

const { protect } = require('../middleware/authMiddleware');

router.post(
    '/register',
    [
        body('name')
            .trim()
            .isLength({ min: 2, max: 50 })
            .withMessage('Name must be between 2 and 50 characters')
            .matches(/^[A-Za-z\s.'-]+$/)
            .withMessage('Name can contain only letters and basic punctuation'),
        body('email').trim().isEmail().withMessage('Valid email is required').normalizeEmail(),
        body('password')
            .isLength({ min: 8, max: 64 })
            .withMessage('Password must be between 8 and 64 characters')
            .matches(/[A-Z]/)
            .withMessage('Password must include at least one uppercase letter')
            .matches(/[a-z]/)
            .withMessage('Password must include at least one lowercase letter')
            .matches(/\d/)
            .withMessage('Password must include at least one number'),
        body('role').optional().isIn(['customer', 'organizer']).withMessage('Invalid role'),
        validate
    ],
    register
);
router.post(
    '/login',
    [
        body('email').trim().isEmail().withMessage('Valid email is required').normalizeEmail(),
        body('password').notEmpty().withMessage('Password is required'),
        validate
    ],
    login
);
router.get('/me', protect, getMe);
router.put(
    '/me',
    protect,
    [
        body('name')
            .optional()
            .trim()
            .isLength({ min: 2, max: 50 })
            .withMessage('Name must be between 2 and 50 characters')
            .matches(/^[A-Za-z\s.'-]+$/)
            .withMessage('Name can contain only letters and basic punctuation'),
        body('phone')
            .optional({ checkFalsy: true })
            .matches(/^[0-9+\-\s()]{7,20}$/)
            .withMessage('Phone must be 7 to 20 characters and valid format'),
        body('profileImage').optional({ checkFalsy: true }).isURL().withMessage('Profile image must be a valid URL'),
        validate
    ],
    updateMe
);

module.exports = router;
