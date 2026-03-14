const express = require('express');
const {
    getCustomerDashboard,
    getOrganizerDashboard,
    getOrganizerTransactions,
    getAdminDashboard
} = require('../controllers/dashboardController');

const router = express.Router();
const { protect, authorize } = require('../middleware/authMiddleware');

router.use(protect);

router.get('/customer', authorize('customer', 'organizer', 'admin'), getCustomerDashboard);
router.get('/organizer', authorize('organizer', 'admin'), getOrganizerDashboard);
router.get('/organizer/transactions', authorize('organizer', 'admin'), getOrganizerTransactions);
router.get('/admin', authorize('admin'), getAdminDashboard);

module.exports = router;
