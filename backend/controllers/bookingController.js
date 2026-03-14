const { Op } = require('sequelize');
const Booking = require('../models/Booking');
const Event = require('../models/Event');
const Seat = require('../models/Seat');
const Transaction = require('../models/Transaction');

const LOCK_MINUTES = 10;

const sanitizeSeatNumbers = (seatNumbers) => {
    if (!Array.isArray(seatNumbers)) return [];
    return [...new Set(
        seatNumbers
            .filter((seat) => typeof seat === 'string')
            .map((seat) => seat.trim().toUpperCase())
            .filter(Boolean)
    )];
};

const clearExpiredLocks = async (eventId) => {
    const now = new Date();
    await Seat.update(
        {
            isLocked: false,
            lockedBy: null,
            lockExpiration: null
        },
        {
            where: {
                eventId,
                isLocked: true,
                lockExpiration: { [Op.lte]: now }
            }
        }
    );
};

exports.lockSeats = async (req, res, next) => {
    try {
        const { eventId } = req.body;
        const seatNumbers = sanitizeSeatNumbers(req.body.seatNumbers);

        if (!eventId || seatNumbers.length === 0) {
            return res.status(400).json({ success: false, error: 'Event id and seat numbers are required' });
        }

        const event = await Event.findByPk(eventId, { attributes: ['id', 'status'] });
        if (!event || event.status !== 'approved') {
            return res.status(404).json({ success: false, error: 'Event not found' });
        }

        await clearExpiredLocks(eventId);

        const seats = await Seat.findAll({ where: { eventId, seatNumber: { [Op.in]: seatNumbers } } });
        if (seats.length !== seatNumbers.length) {
            return res.status(400).json({ success: false, error: 'One or more selected seats are invalid' });
        }

        const now = new Date();
        const conflicts = seats.filter((seat) => (
            seat.isBooked ||
            (
                seat.isLocked &&
                Number(seat.lockedBy) !== Number(req.user.id) &&
                (!seat.lockExpiration || seat.lockExpiration > now)
            )
        ));

        if (conflicts.length > 0) {
            return res.status(409).json({ success: false, error: 'Some seats are no longer available' });
        }

        const lockExpiration = new Date(Date.now() + LOCK_MINUTES * 60 * 1000);
        await Seat.update(
            {
                isLocked: true,
                lockedBy: req.user.id,
                lockExpiration
            },
            {
                where: {
                    eventId,
                    seatNumber: { [Op.in]: seatNumbers }
                }
            }
        );

        res.status(200).json({
            success: true,
            data: {
                eventId,
                seatNumbers,
                lockExpiration
            }
        });
    } catch (err) {
        next(err);
    }
};

exports.releaseSeats = async (req, res, next) => {
    try {
        const { eventId } = req.body;
        const seatNumbers = sanitizeSeatNumbers(req.body.seatNumbers);

        if (!eventId) {
            return res.status(400).json({ success: false, error: 'Event id is required' });
        }

        const filter = {
            eventId,
            lockedBy: req.user.id,
            isBooked: false
        };
        if (seatNumbers.length > 0) {
            filter.seatNumber = { [Op.in]: seatNumbers };
        }

        await Seat.update(
            {
                isLocked: false,
                lockedBy: null,
                lockExpiration: null
            },
            { where: filter }
        );

        res.status(200).json({ success: true });
    } catch (err) {
        next(err);
    }
};

exports.createBooking = async (req, res, next) => {
    try {
        const { eventId } = req.body;
        const seatNumbers = sanitizeSeatNumbers(req.body.seatNumbers);

        if (!eventId || seatNumbers.length === 0) {
            return res.status(400).json({ success: false, error: 'Event id and seat numbers are required' });
        }

        const event = await Event.findByPk(eventId);
        if (!event) {
            return res.status(404).json({ success: false, error: 'Event not found' });
        }
        if (event.status !== 'approved') {
            return res.status(400).json({ success: false, error: 'Event is not open for booking' });
        }
        if (Number(event.availableSeats) < seatNumbers.length) {
            return res.status(400).json({ success: false, error: 'Not enough available seats' });
        }

        await clearExpiredLocks(eventId);
        const now = new Date();
        const lockedSeats = await Seat.findAll({
            where: {
                eventId,
                seatNumber: { [Op.in]: seatNumbers },
                isBooked: false,
                isLocked: true,
                lockedBy: req.user.id,
                lockExpiration: { [Op.gt]: now }
            }
        });

        if (lockedSeats.length !== seatNumbers.length) {
            return res.status(409).json({ success: false, error: 'Please lock seats again before booking' });
        }

        const totalAmount = Number((Number(event.ticketPrice) * seatNumbers.length).toFixed(2));

        const booking = await Booking.create({
            userId: req.user.id,
            eventId,
            seatNumbers,
            totalAmount,
            bookingStatus: 'pending',
            orderId: `ORD-${Math.floor(Math.random() * 1000000)}`
        });

        res.status(201).json({ success: true, data: booking });
    } catch (err) {
        next(err);
    }
};

exports.getMyBookings = async (req, res, next) => {
    try {
        const bookings = await Booking.findAll({
            where: { userId: req.user.id },
            include: [
                {
                    model: Event,
                    as: 'event',
                    attributes: ['id', 'title', 'date', 'venue', 'bannerImage']
                }
            ],
            order: [['createdAt', 'DESC']]
        });
        res.status(200).json({ success: true, count: bookings.length, data: bookings });
    } catch (err) {
        next(err);
    }
};

exports.getMyTransactions = async (req, res, next) => {
    try {
        const transactions = await Transaction.findAll({
            where: { userId: req.user.id, paymentStatus: 'success' },
            include: [
                {
                    model: Event,
                    as: 'event',
                    attributes: ['id', 'title', 'date', 'venue']
                },
                {
                    model: Booking,
                    as: 'booking',
                    attributes: ['id', 'seatNumbers', 'bookingStatus', 'qrCode']
                }
            ],
            order: [['createdAt', 'DESC']]
        });

        res.status(200).json({ success: true, count: transactions.length, data: transactions });
    } catch (err) {
        next(err);
    }
};
