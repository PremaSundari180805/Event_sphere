const hits = new Map();

const createRateLimiter = ({ windowMs, max, message }) => {
    return (req, res, next) => {
        const key = `${req.ip}:${req.baseUrl || ''}:${req.path}`;
        const now = Date.now();
        const record = hits.get(key);

        if (!record || now > record.expiresAt) {
            hits.set(key, { count: 1, expiresAt: now + windowMs });
            return next();
        }

        if (record.count >= max) {
            return res.status(429).json({
                success: false,
                error: message || 'Too many requests, please try again later'
            });
        }

        record.count += 1;
        hits.set(key, record);
        return next();
    };
};

module.exports = { createRateLimiter };
