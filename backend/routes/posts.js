const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Post = require('../models/Post');
const cloudinary = require('cloudinary').v2;
const multer = require('multer');
const fs = require('fs');

// Cloudinary config
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

// Multer config
const upload = multer({ dest: 'uploads/' });

// ─── GET ALL POSTS ───────────────────────────────────────
router.get('/', async (req, res) => {
  try {
    const { category, search, page = 1, limit = 12 } = req.query;
    let query = {};

    if (category && category !== 'All') {
      query.category = category;
    }
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { tags: { $regex: search, $options: 'i' } }
      ];
    }

    const posts = await Post.find(query)
      .populate('author', 'username avatar')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    const total = await Post.countDocuments(query);

    res.json({ 
      posts, 
      totalPages: Math.ceil(total / limit),
      currentPage: page 
    });

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ─── GET SINGLE POST ─────────────────────────────────────
router.get('/:id', async (req, res) => {
  try {
    const post = await Post.findById(req.params.id)
      .populate('author', 'username avatar bio')
      .populate('comments.user', 'username avatar');

    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    // Increment views
    post.views += 1;
    await post.save();

    res.json(post);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ─── CREATE POST ─────────────────────────────────────────
router.post('/', auth, upload.single('image'), async (req, res) => {
  try {
    let imageUrl = '';

    if (req.file) {
      const result = await cloudinary.uploader.upload(req.file.path, {
        folder: 'pinterest-clone',
        transformation: [{ quality: 'auto', fetch_format: 'auto' }]
      });
      imageUrl = result.secure_url;
      fs.unlinkSync(req.file.path);
    } else if (req.body.imageUrl) {
      imageUrl = req.body.imageUrl;
    }

    const tags = req.body.tags 
      ? req.body.tags.split(',').map(t => t.trim()) 
      : [];

    const post = new Post({
      title: req.body.title,
      description: req.body.description,
      category: req.body.category,
      imageUrl,
      tags,
      author: req.user._id
    });

    await post.save();
    await post.populate('author', 'username avatar');

    res.status(201).json(post);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ─── LIKE / UNLIKE POST ──────────────────────────────────
router.put('/:id/like', auth, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    const isLiked = post.likes.includes(req.user._id);

    if (isLiked) {
      post.likes = post.likes.filter(
        id => id.toString() !== req.user._id.toString()
      );
    } else {
      post.likes.push(req.user._id);
    }

    await post.save();
    res.json({ likes: post.likes, isLiked: !isLiked });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ─── SAVE / UNSAVE POST ──────────────────────────────────
router.put('/:id/save', auth, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    const User = require('../models/User');
    const user = await User.findById(req.user._id);

    const isSaved = user.savedPosts.includes(req.params.id);

    if (isSaved) {
      user.savedPosts = user.savedPosts.filter(
        id => id.toString() !== req.params.id
      );
      post.saves = post.saves.filter(
        id => id.toString() !== req.user._id.toString()
      );
    } else {
      user.savedPosts.push(req.params.id);
      post.saves.push(req.user._id);
    }

    await user.save();
    await post.save();

    res.json({ isSaved: !isSaved, savedPosts: user.savedPosts });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ─── ADD COMMENT ─────────────────────────────────────────
router.post('/:id/comment', auth, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    
    post.comments.push({ 
      user: req.user._id, 
      text: req.body.text 
    });

    await post.save();
    await post.populate('comments.user', 'username avatar');

    res.json(post.comments);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ─── DELETE POST ─────────────────────────────────────────
router.delete('/:id', auth, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    if (post.author.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    await post.deleteOne();
    res.json({ message: 'Post deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;