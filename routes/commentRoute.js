const express = require('express');
const Post = require('../models/Post');
const Comment = require('../models/Comment');
const { requireAuth, requireLocalUser } = require('../middleware/auth');

const router = express.Router();

router.post('/', requireAuth, requireLocalUser, async (req, res) => {
    try {
        const commentText = typeof req.body.commentText === 'string' ? req.body.commentText.trim() : '';
        if (!commentText || commentText.length > 2000) {
            return res.status(400).json({ message: 'Comment text is required and must be at most 2000 characters' });
        }

        const post = await Post.findById(req.body.post);
        if (!post) {
            return res.status(404).json({ message: 'Post not found' });
        }

        const comment = await Comment.create({
            commentText,
            post: post._id,
            createdAt: Date.now().toString(),
            createdBy: req.localUser._id
        });
        post.comments.push(comment._id);
        await post.save();

        res.status(201).json(comment);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

router.delete('/:commentId', requireAuth, requireLocalUser, async (req, res) => {
    try {
        const comment = await Comment.findById(req.params.commentId);
        if (!comment) {
            return res.status(404).json({ message: 'Comment not found' });
        }
        if (!comment.createdBy.equals(req.localUser._id)) {
            return res.status(403).json({ message: 'You can only delete your own comments' });
        }

        await Post.findByIdAndUpdate(comment.post, { $pull: { comments: comment._id } });
        await comment.deleteOne();
        res.json(comment);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

module.exports = router;
