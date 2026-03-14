const Event = require('../models/Event');
const User = require('../models/User');
const Transaction = require('../models/Transaction');

const getMissingDocuments = (event) => {
    const docs = event?.documents || {};
    const required = [
        ['organizerIdProof', 'Organizer ID Proof'],
        ['organizationProof', 'Organization Proof'],
        ['venueProof', 'Venue Proof'],
        ['eventPermit', 'Event Permit'],
        ['bankKycProof', 'Bank KYC Proof']
    ];

    return required
        .filter(([key]) => !docs[key] || typeof docs[key] !== 'string' || !docs[key].trim())
        .map(([, label]) => label);
};

exports.getAllEvents = async (req, res, next) => {
    try {
        const events = await Event.findAll({
            include: [
                {
                    model: User,
                    as: 'organizer',
                    attributes: ['id', 'name', 'email']
                }
            ],
            order: [['createdAt', 'DESC']]
        });
        res.status(200).json({ success: true, count: events.length, data: events });
    } catch (err) {
        next(err);
    }
};

exports.approveEvent = async (req, res, next) => {
    try {
        const event = await Event.findByPk(req.params.id);
        if (!event) {
            return res.status(404).json({ success: false, error: 'Event not found' });
        }

        const missingDocuments = getMissingDocuments(event);
        if (missingDocuments.length > 0) {
            return res.status(400).json({
                success: false,
                error: `Cannot approve event. Missing documents: ${missingDocuments.join(', ')}`
            });
        }

        await event.update({ status: 'approved' });
        res.status(200).json({ success: true, data: event });
    } catch (err) {
        next(err);
    }
};

exports.rejectEvent = async (req, res, next) => {
    try {
        const event = await Event.findByPk(req.params.id);
        if (!event) {
            return res.status(404).json({ success: false, error: 'Event not found' });
        }

        await event.update({ status: 'rejected' });
        res.status(200).json({ success: true, data: event });
    } catch (err) {
        next(err);
    }
};

exports.getAllUsers = async (req, res, next) => {
    try {
        const users = await User.findAll({ order: [['createdAt', 'DESC']] });
        res.status(200).json({ success: true, count: users.length, data: users });
    } catch (err) {
        next(err);
    }
};

exports.toggleBlockUser = async (req, res, next) => {
    try {
        const user = await User.findByPk(req.params.userId);
        if (!user) {
            return res.status(404).json({ success: false, error: 'User not found' });
        }

        await user.update({ isBlocked: !user.isBlocked });
        res.status(200).json({ success: true, data: user });
    } catch (err) {
        next(err);
    }
};

exports.getAllTransactions = async (req, res, next) => {
    try {
        const transactions = await Transaction.findAll({
            include: [
                {
                    model: User,
                    as: 'user',
                    attributes: ['id', 'name', 'email']
                },
                {
                    model: Event,
                    as: 'event',
                    attributes: ['id', 'title']
                }
            ],
            order: [['createdAt', 'DESC']]
        });

        res.status(200).json({ success: true, count: transactions.length, data: transactions });
    } catch (err) {
        next(err);
    }
};

exports.getAdminAnalytics = async (req, res, next) => {
    try {
        const transactions = await Transaction.findAll({ where: { paymentStatus: 'success' } });
        const events = await Event.findAll();
        const users = await User.findAll();

        const monthlyRevenueMap = new Map();
        transactions.forEach((transaction) => {
            const key = new Date(transaction.createdAt).toISOString().slice(0, 7);
            const current = monthlyRevenueMap.get(key) || { _id: key, revenue: 0, transactions: 0 };
            current.revenue += Number(transaction.amount);
            current.transactions += 1;
            monthlyRevenueMap.set(key, current);
        });

        const monthlyRevenue = Array.from(monthlyRevenueMap.values())
            .sort((a, b) => a._id.localeCompare(b._id))
            .slice(-12);

        const eventStatusCounts = events.reduce((acc, event) => {
            acc[event.status] = (acc[event.status] || 0) + 1;
            return acc;
        }, {});
        const eventStatusBreakdown = Object.entries(eventStatusCounts).map(([status, count]) => ({
            _id: status,
            count
        }));

        const userRoleCounts = users.reduce((acc, user) => {
            acc[user.role] = (acc[user.role] || 0) + 1;
            return acc;
        }, {});
        const userRoleBreakdown = Object.entries(userRoleCounts).map(([role, count]) => ({
            _id: role,
            count
        }));

        res.status(200).json({
            success: true,
            data: {
                monthlyRevenue,
                eventStatusBreakdown,
                userRoleBreakdown
            }
        });
    } catch (err) {
        next(err);
    }
};
