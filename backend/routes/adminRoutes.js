const express = require('express');
const {
    getAllEvents,
    approveEvent,
    rejectEvent,
    getAllUsers,
    toggleBlockUser,
    getAllTransactions,
    getAdminAnalytics
} = require('../controllers/adminController');

const router = express.Router();

const { protect, authorize } = require('../middleware/authMiddleware');

router.use(protect);
router.use(authorize('admin'));

router.get('/events', getAllEvents);
router.patch('/events/:id/approve', approveEvent);
router.patch('/events/:id/reject', rejectEvent);
router.get('/users', getAllUsers);
router.patch('/block/:userId', toggleBlockUser);
router.patch('/users/:userId/toggle-block', toggleBlockUser);
router.get('/transactions', getAllTransactions);
router.get('/analytics', getAdminAnalytics);

module.exports = router;
