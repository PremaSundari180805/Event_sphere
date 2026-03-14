// Central error handler
const errorHandler = (err, req, res, next) => {
    let error = { ...err };
    error.message = err.message;

    // Log to console for dev
    if (process.env.NODE_ENV !== 'production') {
        console.error(err);
    }

    if (err.name === 'SequelizeUniqueConstraintError') {
        const message = 'Duplicate field value entered';
        error = { message, statusCode: 400 };
    }

    if (err.name === 'SequelizeValidationError') {
        const message = err.errors.map((val) => val.message).join(', ');
        error = { message, statusCode: 400 };
    }

    if (err.name === 'SequelizeForeignKeyConstraintError') {
        error = { message: 'Referenced resource does not exist', statusCode: 400 };
    }

    if (err.name === 'SequelizeDatabaseError' && /Data truncated|Incorrect integer value/i.test(err.message || '')) {
        error = { message: 'Invalid value provided', statusCode: 400 };
    }

    res.status(error.statusCode || 500).json({
        success: false,
        error: error.message || 'Server Error'
    });
};

module.exports = { errorHandler };
