const express = require('express');
const Post = require('../models/Post');
const { requireAuth, requireLocalUser } = require('../middleware/auth');

const router = express.Router();

router.get('/', async (req, res) => {
    try {
        const posts = await Post.find()
            .populate('createdBy')
            .populate('likes')
            .populate({ path: 'comments', populate: { path: 'createdBy', model: 'user' } })
            .sort({ createdAt: -1 });
        res.json(posts);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

router.post('/', requireAuth, requireLocalUser, async (req, res) => {
    const postType = req.body.postType === 'recipe' ? 'recipe' : 'text';
    const postText = typeof req.body.postText === 'string' ? req.body.postText.trim() : '';
    const imageUrl = typeof req.body.imageUrl === 'string' ? req.body.imageUrl : '';
    let recipe;

    if (postText.length > 2000 || imageUrl.length > 2048) {
        return res.status(400).json({ message: 'Post text or image URL is too long' });
    }

    if (postType === 'recipe') {
        const input = req.body.recipe || {};
        const ingredients = Array.isArray(input.ingredients)
            ? input.ingredients.map((item) => String(item).trim()).filter(Boolean)
            : [];
        const instructions = Array.isArray(input.instructions)
            ? input.instructions.map((item) => String(item).trim()).filter(Boolean)
            : [];
        const servings = Number(input.servings);
        const optionalTime = (value) => {
            if (value === undefined || value === null || value === '') return undefined;
            const time = Number(value);
            return Number.isInteger(time) && time >= 0 && time <= 1440 ? time : null;
        };
        const prepTime = optionalTime(input.prepTime);
        const cookTime = optionalTime(input.cookTime);

        if (!postText || !Number.isInteger(servings) || servings < 1 || !ingredients.length || !instructions.length) {
            return res.status(400).json({
                message: 'Recipes require a title, a positive whole-number serving count, ingredients, and instructions'
            });
        }
        if (ingredients.length > 100 || instructions.length > 100 ||
            ingredients.some((item) => item.length > 500) || instructions.some((item) => item.length > 2000)) {
            return res.status(400).json({ message: 'Recipe steps or ingredient lists exceed the allowed size' });
        }
        if (prepTime === null || cookTime === null) {
            return res.status(400).json({ message: 'Prep and cook times must be whole numbers between 0 and 1440 minutes' });
        }

        recipe = {
            title: postText,
            servings,
            prepTime,
            cookTime,
            ingredients,
            instructions
        };
    } else if (!postText) {
        return res.status(400).json({ message: 'Post text is required' });
    }

    try {
        const post = await Post.create({
            postType,
            postText,
            createdAt: Date.now().toString(),
            imageUrl,
            recipe,
            createdBy: req.localUser._id
        });
        res.status(201).json(post);
    } catch (error) {
        res.status(400).json({ message: error.message, errors: error.errors });
    }
});

router.put('/like/:postId', requireAuth, requireLocalUser, async (req, res) => {
    try {
        const update = req.body.isLike
            ? { $addToSet: { likes: req.localUser._id } }
            : { $pull: { likes: req.localUser._id } };

        const post = await Post.findByIdAndUpdate(req.params.postId, update, {
            new: true,
            runValidators: true
        });

        if (!post) {
            return res.status(404).json({ message: 'Post not found' });
        }

        res.json(post);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

module.exports = router;
