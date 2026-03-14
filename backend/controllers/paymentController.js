const { Op, literal } = require('sequelize');
const Booking = require('../models/Booking');
const Event = require('../models/Event');
const Seat = require('../models/Seat');
const Transaction = require('../models/Transaction');
const Stripe = require('stripe');

let stripeClient;

const getStripeClient = () => {
    const secretKey = process.env.STRIPE_SECRET_KEY;
    if (!secretKey) {
        throw new Error('Stripe credentials are not configured');
    }

    if (!stripeClient) {
        stripeClient = new Stripe(secretKey);
    }

    return stripeClient;
};

const buildBaseUrl = (req) => {
    const configuredBaseUrl = process.env.BACKEND_PUBLIC_URL;
    if (configuredBaseUrl) return configuredBaseUrl.replace(/\/$/, '');

    const protocol = req.headers['x-forwarded-proto'] || req.protocol;
    const host = req.headers['x-forwarded-host'] || req.get('host');
    return `${protocol}://${host}`;
};

const isBookingOwner = (booking, user) => {
    if (!booking || !booking.userId || !user || !user.id) return false;
    return Number(booking.userId) === Number(user.id);
};

const syncSeatsForConfirmedBooking = async (confirmedBooking, userId) => {
    await Seat.update(
        {
            isBooked: true,
            isLocked: false,
            lockedBy: null,
            lockExpiration: null
        },
        {
            where: {
                eventId: confirmedBooking.eventId,
                seatNumber: { [Op.in]: confirmedBooking.seatNumbers || [] },
                lockedBy: userId
            }
        }
    );
};

const failBookingAndUnlockSeats = async (booking, userId) => {
    await Booking.update(
        { bookingStatus: 'cancelled' },
        { where: { id: booking.id } }
    );
    await Seat.update(
        { isLocked: false, lockedBy: null, lockExpiration: null },
        {
            where: {
                eventId: booking.eventId,
                seatNumber: { [Op.in]: booking.seatNumbers || [] },
                lockedBy: userId,
                isBooked: false
            }
        }
    );
};

const getRedirectUrl = ({ isSuccess, bookingId, txnid }) => {
    const frontendBase = (process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/$/, '');
    const successPath = process.env.POST_PAYMENT_REDIRECT || '/customer/bookings';
    const failurePath = process.env.PAYMENT_FAILURE_REDIRECT || '/customer/bookings';
    const destination = new URL(`${frontendBase}${isSuccess ? successPath : failurePath}`);

    destination.searchParams.set('paymentStatus', isSuccess ? 'success' : 'failed');
    if (bookingId) destination.searchParams.set('bookingId', String(bookingId));
    if (txnid) destination.searchParams.set('txnid', String(txnid));
    return destination.toString();
};

const upsertTransactionByBooking = async (bookingId, values) => {
    const existing = await Transaction.findOne({ where: { bookingId } });
    if (existing) {
        await existing.update(values);
        return existing;
    }
    return Transaction.create({ bookingId, ...values });
};

const markTransactionStatus = async ({ bookingId, orderId, paymentId, status, signature }) => {
    const filters = [];
    if (bookingId) filters.push({ bookingId });
    if (orderId) filters.push({ orderId });
    if (filters.length === 0) return null;

    const tx = await Transaction.findOne({ where: { [Op.or]: filters } });
    if (!tx) return null;

    await tx.update({
        paymentId: paymentId || tx.paymentId,
        paymentStatus: status,
        signature: signature || tx.signature
    });
    return tx;
};

const confirmBookingAfterPayment = async ({ booking, orderId, paymentId, signature, userId }) => {
    if (booking.bookingStatus === 'confirmed') {
        return booking;
    }
    if (booking.bookingStatus !== 'pending') {
        return null;
    }

    const event = await Event.findByPk(booking.eventId);
    if (!event || event.status !== 'approved') {
        return null;
    }

    const [updatedRows] = await Booking.update(
        {
            bookingStatus: 'confirmed',
            paymentId,
            orderId,
            qrCode: `QR-CODE-${booking.id}-${orderId}`
        },
        {
            where: {
                id: booking.id,
                bookingStatus: 'pending'
            }
        }
    );

    const confirmedBooking = await Booking.findByPk(booking.id);
    if (!updatedRows) {
        return confirmedBooking;
    }

    const seatCount = (confirmedBooking.seatNumbers || []).length;
    const [eventRows] = await Event.update(
        { availableSeats: literal(`availableSeats - ${seatCount}`) },
        {
            where: {
                id: event.id,
                availableSeats: { [Op.gte]: seatCount }
            }
        }
    );

    if (eventRows === 0) {
        await failBookingAndUnlockSeats(confirmedBooking, Number(userId || booking.userId));
        return null;
    }

    await syncSeatsForConfirmedBooking(confirmedBooking, Number(userId || booking.userId));

    await upsertTransactionByBooking(confirmedBooking.id, {
        userId: confirmedBooking.userId,
        eventId: confirmedBooking.eventId,
        orderId,
        paymentId,
        signature,
        amount: confirmedBooking.totalAmount,
        paymentStatus: 'success',
        paymentMethod: 'stripe'
    });

    return confirmedBooking;
};

const parseRawBody = (bodyBuffer) => JSON.parse(bodyBuffer.toString('utf8'));

const findBookingForSession = async (session) => {
    const bookingId = session?.metadata?.bookingId || session?.client_reference_id;
    if (bookingId) {
        const booking = await Booking.findByPk(bookingId);
        if (booking) return booking;
    }

    if (session?.id) {
        return Booking.findOne({ where: { orderId: session.id } });
    }

    return null;
};

const resolveSessionPaymentId = (session) => {
    if (!session) return '';
    if (typeof session.payment_intent === 'string') return session.payment_intent;
    if (session.payment_intent && session.payment_intent.id) return session.payment_intent.id;
    return '';
};

const processStripeSessionResult = async ({ session, isSuccess, signature }) => {
    const orderId = session.id;
    const paymentId = resolveSessionPaymentId(session);
    const booking = await findBookingForSession(session);

    if (!booking) {
        return { booking: null, orderId, paymentId, status: isSuccess ? 'success' : 'failed' };
    }

    if (isSuccess && booking.bookingStatus === 'pending') {
        await confirmBookingAfterPayment({
            booking,
            orderId,
            paymentId,
            signature,
            userId: booking.userId
        });
    }

    if (!isSuccess && booking.bookingStatus === 'pending') {
        await failBookingAndUnlockSeats(booking, Number(booking.userId));
    }

    await markTransactionStatus({
        bookingId: booking.id,
        orderId,
        paymentId,
        status: isSuccess ? 'success' : 'failed',
        signature
    });

    return { booking: await Booking.findByPk(booking.id), orderId, paymentId, status: isSuccess ? 'success' : 'failed' };
};

exports.createOrder = async (req, res, next) => {
    try {
        const { amount, bookingId } = req.body;

        const booking = await Booking.findByPk(bookingId);
        if (!booking) {
            return res.status(404).json({ success: false, error: 'Booking not found' });
        }

        if (!isBookingOwner(booking, req.user)) {
            return res.status(401).json({ success: false, error: 'Not authorized' });
        }
        if (booking.bookingStatus !== 'pending') {
            return res.status(400).json({ success: false, error: `Booking is already ${booking.bookingStatus}` });
        }
        if (Number(amount) !== Number(booking.totalAmount)) {
            return res.status(400).json({ success: false, error: 'Invalid order amount' });
        }

        const stripe = getStripeClient();
        const amountInMinorUnits = Math.round(Number(booking.totalAmount) * 100);
        const currency = String(process.env.CURRENCY || 'INR').toLowerCase();
        const baseUrl = buildBaseUrl(req);

        const successUrl = `${baseUrl}/api/payment/callback?session_id={CHECKOUT_SESSION_ID}`;
        const cancelUrl = `${baseUrl}/api/payment/callback?status=cancelled&bookingId=${booking.id}`;

        const session = await stripe.checkout.sessions.create({
            mode: 'payment',
            success_url: successUrl,
            cancel_url: cancelUrl,
            customer_email: req.user?.email || undefined,
            client_reference_id: String(booking.id),
            metadata: {
                bookingId: String(booking.id),
                eventId: String(booking.eventId),
                userId: String(req.user.id)
            },
            line_items: [
                {
                    quantity: 1,
                    price_data: {
                        currency,
                        unit_amount: amountInMinorUnits,
                        product_data: {
                            name: process.env.PAYMENT_DESCRIPTION_DEFAULT || `Event Booking ${String(booking.id).slice(-8)}`,
                            description: `Booking for ${(booking.seatNumbers || []).length} seat(s)`
                        }
                    }
                }
            ]
        });

        await booking.update({ orderId: session.id });

        await upsertTransactionByBooking(booking.id, {
            userId: req.user.id,
            eventId: booking.eventId,
            orderId: session.id,
            amount: booking.totalAmount,
            paymentStatus: 'created',
            paymentMethod: 'stripe'
        });

        return res.status(200).json({
            success: true,
            data: {
                sessionId: session.id,
                checkoutUrl: session.url,
                bookingId: booking.id,
                publishableKey: process.env.STRIPE_PUBLISHABLE_KEY || ''
            }
        });
    } catch (err) {
        return next(err);
    }
};

exports.verifyPayment = async (req, res, next) => {
    try {
        const { bookingId, sessionId } = req.body;
        if (!bookingId || !sessionId) {
            return res.status(400).json({ success: false, error: 'bookingId and sessionId are required' });
        }

        const booking = await Booking.findByPk(bookingId);
        if (!booking) {
            return res.status(404).json({ success: false, error: 'Booking not found' });
        }

        if (!isBookingOwner(booking, req.user)) {
            return res.status(401).json({ success: false, error: 'Not authorized' });
        }

        const stripe = getStripeClient();
        const session = await stripe.checkout.sessions.retrieve(sessionId, { expand: ['payment_intent'] });

        if (session.id !== booking.orderId) {
            return res.status(400).json({ success: false, error: 'Session does not match booking order id' });
        }

        const isPaid = session.payment_status === 'paid';
        const processed = await processStripeSessionResult({
            session,
            isSuccess: isPaid,
            signature: 'manual-verify'
        });

        if (!isPaid) {
            return res.status(400).json({ success: false, error: 'Payment is not completed' });
        }

        return res.status(200).json({
            success: true,
            data: {
                bookingId: processed.booking?.id || booking.id,
                orderId: processed.orderId,
                paymentId: processed.paymentId,
                redirectUrl: getRedirectUrl({
                    isSuccess: true,
                    bookingId: processed.booking?.id || booking.id,
                    txnid: processed.paymentId || processed.orderId
                })
            }
        });
    } catch (err) {
        return next(err);
    }
};

exports.handleCallback = async (req, res, next) => {
    try {
        const source = req.method === 'GET' ? req.query : req.body;
        const sessionId = source.session_id || source.sessionId;
        const status = String(source.status || '').toLowerCase();
        const fallbackBookingId = source.bookingId;

        if (status === 'cancelled') {
            const booking = fallbackBookingId ? await Booking.findByPk(fallbackBookingId) : null;
            if (booking && booking.bookingStatus === 'pending') {
                await failBookingAndUnlockSeats(booking, Number(booking.userId));
                await markTransactionStatus({
                    bookingId: booking.id,
                    orderId: booking.orderId,
                    paymentId: '',
                    status: 'failed',
                    signature: 'cancelled'
                });
            }

            const redirectUrl = getRedirectUrl({
                isSuccess: false,
                bookingId: booking?.id || fallbackBookingId,
                txnid: ''
            });

            if (req.headers.accept && req.headers.accept.includes('application/json')) {
                return res.status(200).json({ success: false, bookingId: booking?.id || fallbackBookingId });
            }
            return res.redirect(302, redirectUrl);
        }

        if (!sessionId) {
            return res.status(400).json({ success: false, error: 'Missing session_id in callback' });
        }

        const stripe = getStripeClient();
        const session = await stripe.checkout.sessions.retrieve(sessionId, { expand: ['payment_intent'] });
        const isPaid = session.payment_status === 'paid';

        const processed = await processStripeSessionResult({
            session,
            isSuccess: isPaid,
            signature: 'callback'
        });

        const redirectUrl = getRedirectUrl({
            isSuccess: isPaid,
            bookingId: processed.booking?.id,
            txnid: processed.paymentId || processed.orderId
        });

        if (req.headers.accept && req.headers.accept.includes('application/json')) {
            return res.status(200).json({
                success: isPaid,
                bookingId: processed.booking?.id,
                txnid: processed.paymentId || processed.orderId
            });
        }

        return res.redirect(302, redirectUrl);
    } catch (err) {
        return next(err);
    }
};

exports.handleWebhook = async (req, res, next) => {
    try {
        const stripe = getStripeClient();
        const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.from(JSON.stringify(req.body || {}));
        const signatureHeader = req.headers['stripe-signature'];
        const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

        let event;
        if (webhookSecret) {
            event = stripe.webhooks.constructEvent(rawBody, signatureHeader, webhookSecret);
        } else {
            event = Buffer.isBuffer(req.body) ? parseRawBody(req.body) : (req.body || {});
        }

        const type = String(event.type || '').toLowerCase();
        const dataObject = event?.data?.object || {};

        if (type === 'checkout.session.completed' || type === 'checkout.session.async_payment_succeeded') {
            await processStripeSessionResult({
                session: dataObject,
                isSuccess: true,
                signature: event.id || ''
            });
        }

        if (type === 'checkout.session.expired' || type === 'checkout.session.async_payment_failed') {
            await processStripeSessionResult({
                session: dataObject,
                isSuccess: false,
                signature: event.id || ''
            });
        }

        return res.status(200).json({ received: true });
    } catch (err) {
        return next(err);
    }
};
