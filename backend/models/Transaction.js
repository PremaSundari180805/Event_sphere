const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Transaction = sequelize.define('Transaction', {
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
    bookingId: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        unique: true
    },
    orderId: {
        type: DataTypes.STRING,
        allowNull: false
    },
    paymentId: {
        type: DataTypes.STRING,
        allowNull: true,
        unique: true
    },
    signature: {
        type: DataTypes.STRING,
        allowNull: true
    },
    amount: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false
    },
    paymentStatus: {
        type: DataTypes.ENUM('created', 'success', 'failed'),
        allowNull: false,
        defaultValue: 'created'
    },
    paymentMethod: {
        type: DataTypes.STRING(50),
        allowNull: true
    }
}, {
    tableName: 'transactions',
    timestamps: true
});

Transaction.prototype.toJSON = function toJSON() {
    const values = { ...this.get() };
    values._id = values.id;
    return values;
};

module.exports = Transaction;
