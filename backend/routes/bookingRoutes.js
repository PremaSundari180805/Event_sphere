const express = require('express');
const { body } = require('express-validator');
const {
    createBooking,
    getMyBookings,
    getMyTransactions,
    lockSeats,
    releaseSeats
} = require('../controllers/bookingController');
const { validate } = require('../middleware/validationMiddleware');

const router = express.Router();
const { protect } = require('../middleware/authMiddleware');

router.use(protect);

router.post(
    '/',
    [
        body('eventId').notEmpty().withMessage('Event id is required'),
        body('seatNumbers').isArray({ min: 1 }).withMessage('At least one seat is required'),
        validate
    ],
    createBooking
);
router.post(
    '/lock-seats',
    [
        body('eventId').notEmpty().withMessage('Event id is required'),
        body('seatNumbers').isArray({ min: 1 }).withMessage('At least one seat is required'),
        validate
    ],
    lockSeats
);
router.post(
    '/release-seats',
    [
        body('eventId').notEmpty().withMessage('Event id is required'),
        body('seatNumbers').optional().isArray().withMessage('Seat numbers must be an array'),
        validate
    ],
    releaseSeats
);
router.get('/my', getMyBookings);
router.get('/history', getMyTransactions);

module.exports = router;
