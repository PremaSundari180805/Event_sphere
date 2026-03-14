const { Op } = require('sequelize');
const Event = require('../models/Event');
const Booking = require('../models/Booking');
const Seat = require('../models/Seat');
const User = require('../models/User');

const normalizeCategory = (value) => {
    if (!value || typeof value !== 'string') return value;
    return value.trim().toLowerCase();
};

const buildSeatNumbers = (totalSeats) => {
    const columns = 10;
    const seats = [];
    for (let index = 0; index < totalSeats; index += 1) {
        const row = String.fromCharCode(65 + Math.floor(index / columns));
        const col = (index % columns) + 1;
        seats.push(`${row}${col}`);
    }
    return seats;
};

exports.getEvents = async (req, res, next) => {
    try {
        const filters = { status: 'approved' };
        if (req.query.category) {
            filters.category = normalizeCategory(req.query.category);
        }

        const events = await Event.findAll({
            where: filters,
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

exports.getEvent = async (req, res, next) => {
    try {
        const event = await Event.findByPk(req.params.id, {
            include: [
                {
                    model: User,
                    as: 'organizer',
                    attributes: ['id', 'name']
                }
            ]
        });

        if (!event || event.status !== 'approved') {
            return res.status(404).json({ success: false, error: 'Event not found' });
        }

        res.status(200).json({ success: true, data: event });
    } catch (err) {
        next(err);
    }
};

exports.createEvent = async (req, res, next) => {
    try {
        const totalSeats = Number(req.body.totalSeats);
        if (!Number.isInteger(totalSeats) || totalSeats <= 0) {
            return res.status(400).json({ success: false, error: 'Total seats must be a positive integer' });
        }

        const requiredDocs = ['organizerIdProof', 'organizationProof', 'venueProof', 'eventPermit', 'bankKycProof'];
        for (const doc of requiredDocs) {
            if (!req.files || !req.files[doc] || req.files[doc].length === 0) {
                return res.status(400).json({ success: false, error: `${doc} document is required` });
            }
        }

        req.body.organizerId = req.user.id;
        req.body.totalSeats = totalSeats;
        req.body.availableSeats = totalSeats;
        req.body.category = normalizeCategory(req.body.category);

        const path = require('path');
        req.body.documents = {
            organizerIdProof: path.basename(req.files.organizerIdProof[0].path),
            organizationProof: path.basename(req.files.organizationProof[0].path),
            venueProof: path.basename(req.files.venueProof[0].path),
            eventPermit: path.basename(req.files.eventPermit[0].path),
            bankKycProof: path.basename(req.files.bankKycProof[0].path)
        };

        const event = await Event.create(req.body);
        const seatNumbers = buildSeatNumbers(totalSeats);
        await Seat.bulkCreate(seatNumbers.map((seatNumber) => ({
            eventId: event.id,
            seatNumber
        })));

        res.status(201).json({
            success: true,
            data: event
        });
    } catch (err) {
        next(err);
    }
};

exports.updateEvent = async (req, res, next) => {
    try {
        const event = await Event.findByPk(req.params.id);

        if (!event) {
            return res.status(404).json({ success: false, error: 'Event not found' });
        }

        if (Number(event.organizerId) !== Number(req.user.id) && req.user.role !== 'admin') {
            return res.status(401).json({ success: false, error: 'User not authorized to update this event' });
        }

        if (req.body.category) {
            req.body.category = normalizeCategory(req.body.category);
        }

        await event.update(req.body);

        res.status(200).json({ success: true, data: event });
    } catch (err) {
        next(err);
    }
};

exports.getMyEvents = async (req, res, next) => {
    try {
        const events = await Event.findAll({ where: { organizerId: req.user.id }, order: [['createdAt', 'DESC']] });
        res.status(200).json({ success: true, count: events.length, data: events });
    } catch (err) {
        next(err);
    }
};

exports.getEventBookings = async (req, res, next) => {
    try {
        const event = await Event.findByPk(req.params.id);
        if (!event) {
            return res.status(404).json({ success: false, error: 'Event not found' });
        }

        if (Number(event.organizerId) !== Number(req.user.id) && req.user.role !== 'admin') {
            return res.status(401).json({ success: false, error: 'Not authorized to view bookings' });
        }

        const bookings = await Booking.findAll({
            where: { eventId: req.params.id },
            include: [
                {
                    model: User,
                    as: 'user',
                    attributes: ['id', 'name', 'email']
                }
            ],
            order: [['createdAt', 'DESC']]
        });

        res.status(200).json({ success: true, count: bookings.length, data: bookings });
    } catch (err) {
        next(err);
    }
};

exports.getEventSeats = async (req, res, next) => {
    try {
        const event = await Event.findByPk(req.params.id, { attributes: ['id', 'status'] });
        if (!event || event.status !== 'approved') {
            return res.status(404).json({ success: false, error: 'Event not found' });
        }

        const now = new Date();
        await Seat.update(
            {
                isLocked: false,
                lockedBy: null,
                lockExpiration: null
            },
            {
                where: {
                    eventId: req.params.id,
                    isLocked: true,
                    lockExpiration: { [Op.lte]: now }
                }
            }
        );

        const seats = await Seat.findAll({
            where: { eventId: req.params.id },
            attributes: ['seatNumber', 'isBooked', 'isLocked', 'lockExpiration'],
            order: [['seatNumber', 'ASC']]
        });

        const data = seats.map((seat) => ({
            seatNumber: seat.seatNumber,
            status: seat.isBooked ? 'booked' : seat.isLocked ? 'locked' : 'available'
        }));

        res.status(200).json({ success: true, count: data.length, data });
    } catch (err) {
        next(err);
    }
};

exports.getOrganizerRevenue = async (req, res, next) => {
    try {
        const events = await Event.findAll({ where: { organizerId: req.user.id }, attributes: ['id'] });
        const eventIds = events.map((event) => event.id);

        const bookings = eventIds.length === 0
            ? []
            : await Booking.findAll({
                where: {
                    eventId: { [Op.in]: eventIds },
                    bookingStatus: 'confirmed'
                }
            });

        const totalRevenue = bookings.reduce((acc, curr) => acc + Number(curr.totalAmount), 0);

        res.status(200).json({ success: true, data: { totalRevenue, bookingsCount: bookings.length } });
    } catch (err) {
        next(err);
    }
};
