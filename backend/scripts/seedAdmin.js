const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');

dotenv.config();

const { connectDB } = require('../config/db');
const User = require('../models/User');

const seedAdmin = async () => {
    const {
        ADMIN_NAME = 'Admin',
        ADMIN_EMAIL = 'admin@eventsphere.com',
        ADMIN_PASSWORD = 'Admin@12345'
    } = process.env;

    if (!process.env.DB_NAME || !process.env.DB_USER) {
        console.error('DB_NAME and DB_USER are required in .env');
        process.exit(1);
    }

    if (ADMIN_PASSWORD.length < 6) {
        console.error('ADMIN_PASSWORD must be at least 6 characters');
        process.exit(1);
    }

    try {
        await connectDB();

        const hashedPassword = await bcrypt.hash(ADMIN_PASSWORD, 10);
        const existingUser = await User.unscoped().findOne({ where: { email: ADMIN_EMAIL } });
        let user;

        if (existingUser) {
            await existingUser.update({
                name: ADMIN_NAME,
                email: ADMIN_EMAIL,
                password: hashedPassword,
                role: 'admin',
                isBlocked: false
            });
            user = existingUser;
        } else {
            user = await User.create({
                name: ADMIN_NAME,
                email: ADMIN_EMAIL,
                password: hashedPassword,
                role: 'admin',
                isBlocked: false
            });
        }

        console.log('Admin user is ready.');
        console.log(`Name: ${user.name}`);
        console.log(`Email: ${user.email}`);
        console.log(`Password: ${ADMIN_PASSWORD}`);
        console.log('Login from UI and open /admin');
    } catch (error) {
        console.error(`Failed to seed admin: ${error.message}`);
        process.exitCode = 1;
    }
};

seedAdmin();
