const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Event = sequelize.define('Event', {
    id: {
        type: DataTypes.INTEGER.UNSIGNED,
        autoIncrement: true,
        primaryKey: true
    },
    title: {
        type: DataTypes.STRING(100),
        allowNull: false,
        validate: {
            notEmpty: { msg: 'Please provide an event title' },
            len: {
                args: [1, 100],
                msg: 'Title cannot be more than 100 characters'
            }
        }
    },
    description: {
        type: DataTypes.TEXT,
        allowNull: false,
        validate: {
            notEmpty: { msg: 'Please provide a description' }
        }
    },
    category: {
        type: DataTypes.STRING(50),
        allowNull: false,
        validate: {
            notEmpty: { msg: 'Please provide a category' }
        }
    },
    bannerImage: {
        type: DataTypes.STRING,
        allowNull: true
    },
    venue: {
        type: DataTypes.STRING(150),
        allowNull: false,
        validate: {
            notEmpty: { msg: 'Please provide a venue name' }
        }
    },
    venueAddress: {
        type: DataTypes.STRING,
        allowNull: true
    },
    date: {
        type: DataTypes.DATE,
        allowNull: false,
        validate: {
            isDate: { msg: 'Please provide event date' }
        }
    },
    time: {
        type: DataTypes.STRING(30),
        allowNull: true
    },
    totalSeats: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        validate: {
            min: {
                args: [1],
                msg: 'Please provide total seats'
            }
        }
    },
    availableSeats: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false
    },
    ticketPrice: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        validate: {
            min: {
                args: [0],
                msg: 'Please provide ticket price'
            }
        }
    },
    organizerId: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false
    },
    status: {
        type: DataTypes.ENUM('pending', 'approved', 'rejected'),
        allowNull: false,
        defaultValue: 'pending'
    },
    documents: {
        type: DataTypes.JSON,
        allowNull: false
    }
}, {
    tableName: 'events',
    timestamps: true,
    indexes: [
        { fields: ['organizerId'] },
        { fields: ['status'] },
        { fields: ['category'] }
    ]
});

Event.prototype.toJSON = function toJSON() {
    const values = { ...this.get() };
    values._id = values.id;
    return values;
};

module.exports = Event;
