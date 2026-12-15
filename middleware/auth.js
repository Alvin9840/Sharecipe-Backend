const { getAuth } = require('@clerk/express');
const User = require('../models/User');

function requireAuth(req, res, next) {
    const auth = getAuth(req);
    if (!auth.userId) {
        return res.status(401).json({ message: 'Authentication required' });
    }

    req.auth = auth;
    next();
}

async function requireLocalUser(req, res, next) {
    try {
        const user = await User.findOne({ clerkId: req.auth.userId });
        if (!user) {
            return res.status(409).json({ message: 'User profile has not been synced yet' });
        }

        req.localUser = user;
        next();
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
}

module.exports = { requireAuth, requireLocalUser };
