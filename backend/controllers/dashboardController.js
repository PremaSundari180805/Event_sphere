const { Op } = require('sequelize');
const Booking = require('../models/Booking');
const Event = require('../models/Event');
const Transaction = require('../models/Transaction');
const User = require('../models/User');

exports.getCustomerDashboard = async (req, res, next) => {
    try {
        const bookings = await Booking.findAll({
            where: { userId: req.user.id },
            order: [['createdAt', 'DESC']]
        });
        const totalTickets = bookings.reduce((acc, curr) => acc + ((curr.seatNumbers || []).length), 0);

        const activeBookings = bookings.filter((booking) => booking.bookingStatus === 'confirmed');
        const recentActivity = activeBookings.slice(0, 5).map((booking) => ({
            activity: `Booked ${(booking.seatNumbers || []).length} seats`,
            date: booking.createdAt,
            amount: Number(booking.totalAmount)
        }));

        res.status(200).json({
            success: true,
            data: {
                totalTickets,
                upcomingEvents: activeBookings.length,
                recentActivity
            }
        });
    } catch (err) {
        next(err);
    }
};

exports.getOrganizerDashboard = async (req, res, next) => {
    try {
        const events = await Event.findAll({ where: { organizerId: req.user.id } });
        const eventIds = events.map((event) => event.id);
        const bookings = eventIds.length === 0
            ? []
            : await Booking.findAll({
                where: {
                    eventId: { [Op.in]: eventIds },
                    bookingStatus: 'confirmed'
                }
            });

        const totalEvents = events.length;
        const ticketsSold = bookings.reduce((acc, curr) => acc + ((curr.seatNumbers || []).length), 0);
        const totalRevenue = bookings.reduce((acc, curr) => acc + Number(curr.totalAmount), 0);

        res.status(200).json({
            success: true,
            data: {
                totalEvents,
                ticketsSold,
                totalRevenue,
                confirmedTransactions: bookings.length,
                monthlyAnalytics: []
            }
        });
    } catch (err) {
        next(err);
    }
};

exports.getOrganizerTransactions = async (req, res, next) => {
    try {
        const events = await Event.findAll({ where: { organizerId: req.user.id }, attributes: ['id'] });
        const eventIds = events.map((event) => event.id);

        if (eventIds.length === 0) {
            return res.status(200).json({ success: true, count: 0, data: [] });
        }

        const transactions = await Transaction.findAll({
            where: {
                eventId: { [Op.in]: eventIds },
                paymentStatus: 'success'
            },
            include: [
                {
                    model: Event,
                    as: 'event',
                    attributes: ['id', 'title', 'date', 'venue']
                },
                {
                    model: Booking,
                    as: 'booking',
                    attributes: ['id', 'seatNumbers', 'bookingStatus']
                },
                {
                    model: User,
                    as: 'user',
                    attributes: ['id', 'name', 'email']
                }
            ],
            order: [['createdAt', 'DESC']]
        });

        res.status(200).json({
            success: true,
            count: transactions.length,
            data: transactions
        });
    } catch (err) {
        next(err);
    }
};

exports.getAdminDashboard = async (req, res, next) => {
    try {
        const totalUsers = await User.count();
        const totalEvents = await Event.count();
        const transactions = await Transaction.findAll({ where: { paymentStatus: 'success' } });
        const totalRevenue = transactions.reduce((acc, curr) => acc + Number(curr.amount), 0);
        const pendingEvents = await Event.count({ where: { status: 'pending' } });

        res.status(200).json({
            success: true,
            data: {
                totalUsers,
                totalEvents,
                totalRevenue,
                pendingApprovals: pendingEvents
            }
        });
    } catch (err) {
        next(err);
    }
};
