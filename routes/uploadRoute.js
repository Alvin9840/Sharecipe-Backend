const express = require('express');
const fs = require('fs/promises');
const path = require('path');
const { randomUUID } = require('crypto');
const { requireAuth, requireLocalUser } = require('../middleware/auth');

const router = express.Router();
const uploadDirectory = path.join(__dirname, '..', 'uploads');
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

function detectImage(buffer) {
    if (buffer.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return 'jpg';
    if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
    if (buffer.subarray(0, 4).toString() === 'GIF8') return 'gif';
    if (buffer.subarray(0, 4).toString() === 'RIFF' && buffer.subarray(8, 12).toString() === 'WEBP') return 'webp';
    return null;
}

router.post('/', requireAuth, requireLocalUser, async (req, res) => {
    const match = typeof req.body.imageData === 'string'
        ? req.body.imageData.match(/^data:image\/(jpeg|png|gif|webp);base64,([A-Za-z0-9+/=]+)$/)
        : null;
    if (!match) {
        return res.status(400).json({ message: 'Upload a JPEG, PNG, GIF, or WebP image' });
    }

    const imageBuffer = Buffer.from(match[2], 'base64');
    if (!imageBuffer.length || imageBuffer.length > MAX_IMAGE_BYTES) {
        return res.status(413).json({ message: 'Images must be smaller than 5 MB' });
    }

    const extension = detectImage(imageBuffer);
    if (!extension) {
        return res.status(400).json({ message: 'The uploaded file is not a supported image' });
    }

    try {
        await fs.mkdir(uploadDirectory, { recursive: true });
        const filename = `${randomUUID()}.${extension}`;
        await fs.writeFile(path.join(uploadDirectory, filename), imageBuffer, { flag: 'wx' });
        const apiUrl = process.env.API_URL || `http://localhost:${process.env.PORT || 8000}`;
        res.status(201).json({ imageUrl: `${apiUrl}/uploads/${filename}` });
    } catch (error) {
        res.status(500).json({ message: 'Could not save the image' });
    }
});

module.exports = router;
