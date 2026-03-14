const { Sequelize } = require('sequelize');

const sequelize = new Sequelize(
    process.env.DB_NAME,
    process.env.DB_USER,
    process.env.DB_PASSWORD,
    {
        host: process.env.DB_HOST || '127.0.0.1',
        port: Number(process.env.DB_PORT || 3306),
        dialect: 'mysql',
        logging: process.env.DB_LOGGING === 'true' ? console.log : false
    }
);

const connectDB = async () => {
    try {
        require('../models');
        await sequelize.authenticate();

        const syncOptions = {};
        if (process.env.DB_ALTER === 'true') {
            syncOptions.alter = true;
        }
        if (process.env.DB_FORCE === 'true') {
            syncOptions.force = true;
        }

        await sequelize.sync(syncOptions);
        console.log(`MySQL Connected: ${process.env.DB_HOST || '127.0.0.1'}`);
    } catch (error) {
        console.error(`Error: ${error.message}`);
        process.exit(1);
    }
};

module.exports = sequelize;
module.exports.connectDB = connectDB;
