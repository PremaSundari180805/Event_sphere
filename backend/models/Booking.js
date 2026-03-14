const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Booking = sequelize.define('Booking', {
    id: {
        type: DataTypes.INTEGER.UNSIGNED,
        autoIncrement: true,
        primaryKey: true
    },
    userId: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false
    },
    eventId: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false
    },
    seatNumbers: {
        type: DataTypes.JSON,
        allowNull: false,
        defaultValue: []
    },
    totalAmount: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false
    },
    paymentId: {
        type: DataTypes.STRING,
        allowNull: true
    },
    orderId: {
        type: DataTypes.STRING,
        allowNull: true
    },
    bookingStatus: {
        type: DataTypes.ENUM('pending', 'confirmed', 'cancelled'),
        allowNull: false,
        defaultValue: 'pending'
    },
    qrCode: {
        type: DataTypes.STRING,
        allowNull: true
    },
    isUsed: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false
    }
}, {
    tableName: 'bookings',
    timestamps: true,
    indexes: [
        { fields: ['userId'] },
        { fields: ['eventId'] },
        { fields: ['paymentId'] }
    ]
});

Booking.prototype.toJSON = function toJSON() {
    const values = { ...this.get() };
    values._id = values.id;
    return values;
};

module.exports = Booking;
