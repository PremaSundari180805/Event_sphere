const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Seat = sequelize.define('Seat', {
    id: {
        type: DataTypes.INTEGER.UNSIGNED,
        autoIncrement: true,
        primaryKey: true
    },
    eventId: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false
    },
    seatNumber: {
        type: DataTypes.STRING(20),
        allowNull: false
    },
    isBooked: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false
    },
    isLocked: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false
    },
    lockedBy: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: true
    },
    lockExpiration: {
        type: DataTypes.DATE,
        allowNull: true
    }
}, {
    tableName: 'seats',
    timestamps: false,
    indexes: [
        {
            unique: true,
            fields: ['eventId', 'seatNumber']
        }
    ]
});

Seat.prototype.toJSON = function toJSON() {
    const values = { ...this.get() };
    values._id = values.id;
    return values;
};

module.exports = Seat;
