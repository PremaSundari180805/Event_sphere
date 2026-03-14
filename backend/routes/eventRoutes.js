const express = require('express');
const { body } = require('express-validator');
const { uploadEventDocuments } = require('../middleware/uploadMiddleware');
const { protect, authorize } = require('../middleware/authMiddleware');
const { validate } = require('../middleware/validationMiddleware');
const {
    getEvents,
    getEvent,
    createEvent,
    updateEvent,
    getMyEvents,
    getOrganizerRevenue,
    getEventBookings,
    getEventSeats
} = require('../controllers/eventController');

const router = express.Router();

router.get('/', getEvents);
router.get('/my', protect, authorize('organizer'), getMyEvents);
router.get('/revenue', protect, authorize('organizer'), getOrganizerRevenue);
router.get('/bookings/:id', protect, authorize('organizer', 'admin'), getEventBookings);
router.get('/:id/seats', getEventSeats);
router.get('/:id', getEvent);
router.post(
    '/',
    protect,
    authorize('organizer'),
    uploadEventDocuments,
    [
        body('title')
            .trim()
            .isLength({ min: 3, max: 100 })
            .withMessage('Title must be between 3 and 100 characters'),
        body('description')
            .trim()
            .isLength({ min: 20, max: 2000 })
            .withMessage('Description must be between 20 and 2000 characters'),
        body('category')
            .trim()
            .toLowerCase()
            .isIn(['music', 'tech', 'sports', 'workshop'])
            .withMessage('Category must be one of music, tech, sports, or workshop'),
        body('venue')
            .trim()
            .isLength({ min: 3, max: 150 })
            .withMessage('Venue must be between 3 and 150 characters'),
        body('date')
            .isISO8601()
            .withMessage('Valid date is required')
            .custom((value) => new Date(value) > new Date())
            .withMessage('Event date must be in the future'),
        body('ticketPrice').isFloat({ min: 0 }).withMessage('Ticket price must be a positive number'),
        body('totalSeats').isInt({ min: 1 }).withMessage('Total seats must be at least 1'),
        body('bannerImage')
            .optional({ checkFalsy: true })
            .isURL()
            .withMessage('Banner image must be a valid URL'),
        validate
    ],
    createEvent
);
router.put(
    '/:id',
    protect,
    authorize('organizer'),
    [
        body('title')
            .optional()
            .trim()
            .isLength({ min: 3, max: 100 })
            .withMessage('Title must be between 3 and 100 characters'),
        body('description')
            .optional()
            .trim()
            .isLength({ min: 20, max: 2000 })
            .withMessage('Description must be between 20 and 2000 characters'),
        body('category')
            .optional()
            .trim()
            .toLowerCase()
            .isIn(['music', 'tech', 'sports', 'workshop'])
            .withMessage('Category must be one of music, tech, sports, or workshop'),
        body('venue')
            .optional()
            .trim()
            .isLength({ min: 3, max: 150 })
            .withMessage('Venue must be between 3 and 150 characters'),
        body('date')
            .optional()
            .isISO8601()
            .withMessage('Valid date is required')
            .custom((value) => new Date(value) > new Date())
            .withMessage('Event date must be in the future'),
        body('ticketPrice').optional().isFloat({ min: 0 }).withMessage('Ticket price must be a positive number'),
        body('bannerImage')
            .optional({ checkFalsy: true })
            .isURL()
            .withMessage('Banner image must be a valid URL'),
        validate
    ],
    updateEvent
);

module.exports = router;
