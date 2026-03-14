const User = require('./User');
const Category = require('./Category');
const Event = require('./Event');
const Seat = require('./Seat');
const Booking = require('./Booking');
const Transaction = require('./Transaction');

Event.belongsTo(User, { foreignKey: 'organizerId', as: 'organizer' });
User.hasMany(Event, { foreignKey: 'organizerId', as: 'organizedEvents' });

Seat.belongsTo(Event, { foreignKey: 'eventId', as: 'event' });
Event.hasMany(Seat, { foreignKey: 'eventId', as: 'seats' });
Seat.belongsTo(User, { foreignKey: 'lockedBy', as: 'lockedUser' });

Booking.belongsTo(User, { foreignKey: 'userId', as: 'user' });
User.hasMany(Booking, { foreignKey: 'userId', as: 'bookings' });
Booking.belongsTo(Event, { foreignKey: 'eventId', as: 'event' });
Event.hasMany(Booking, { foreignKey: 'eventId', as: 'bookings' });

Transaction.belongsTo(User, { foreignKey: 'userId', as: 'user' });
User.hasMany(Transaction, { foreignKey: 'userId', as: 'transactions' });
Transaction.belongsTo(Event, { foreignKey: 'eventId', as: 'event' });
Event.hasMany(Transaction, { foreignKey: 'eventId', as: 'transactions' });
Transaction.belongsTo(Booking, { foreignKey: 'bookingId', as: 'booking' });
Booking.hasOne(Transaction, { foreignKey: 'bookingId', as: 'transaction' });

module.exports = {
    User,
    Category,
    Event,
    Seat,
    Booking,
    Transaction
};
