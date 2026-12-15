const express = require('express');
const { clerkClient } = require('@clerk/express');
const User = require('../models/User');
const { requireAuth, requireLocalUser } = require('../middleware/auth');

const router = express.Router();

// Create or refresh the MongoDB profile from the authenticated Clerk account.
router.post('/', requireAuth, async (req, res) => {
    try {
        const clerkUser = await clerkClient.users.getUser(req.auth.userId);
        const primaryEmail = clerkUser.emailAddresses.find(
            (email) => email.id === clerkUser.primaryEmailAddressId
        )?.emailAddress;

        if (!primaryEmail) {
            return res.status(400).json({ message: 'A primary email is required to create a profile' });
        }

        const profileData = {
            clerkId: clerkUser.id,
            name: clerkUser.fullName || clerkUser.username || primaryEmail.split('@')[0],
            email: primaryEmail,
            image: clerkUser.imageUrl
        };

        let user = await User.findOne({ clerkId: clerkUser.id });
        if (!user) {
            user = await User.findOne({ email: primaryEmail });
        }

        if (user) {
            Object.assign(user, profileData);
            await user.save();
        } else {
            user = await User.create(profileData);
        }

        res.status(200).json(user);
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ message: 'This account is already linked to another profile' });
        }
        res.status(500).json({ message: error.message });
    }
});

router.get('/me', requireAuth, requireLocalUser, (req, res) => {
    res.json(req.localUser);
});

module.exports = router;
