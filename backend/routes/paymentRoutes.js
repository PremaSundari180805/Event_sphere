const express = require('express');
const { body } = require('express-validator');
const { createOrder, verifyPayment, handleCallback } = require('../controllers/paymentController');
const { validate } = require('../middleware/validationMiddleware');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/callback', handleCallback);
router.post('/callback', handleCallback);

router.use(protect);

router.post(
    '/create-order',
    [
        body('bookingId').notEmpty().withMessage('Booking id is required'),
        body('amount').isFloat({ min: 0 }).withMessage('Amount must be a valid number'),
        validate
    ],
    createOrder
);
router.post(
    '/verify',
    [
        body('bookingId').notEmpty().withMessage('Booking id is required'),
        body('sessionId').notEmpty().withMessage('sessionId is required'),
        validate
    ],
    verifyPayment
);

module.exports = router;
