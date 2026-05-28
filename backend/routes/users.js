const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const User = require('../models/User');
const Post = require('../models/Post');

// ─── GET USER PROFILE ────────────────────────────────────
router.get('/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select('-password')
      .populate('savedPosts');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const posts = await Post.find({ author: req.params.id })
      .sort({ createdAt: -1 });

    res.json({ user, posts });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ─── UPDATE USER PROFILE ─────────────────────────────────
router.put('/update', auth, async (req, res) => {
  try {
    const { username, bio, website, avatar } = req.body;

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { username, bio, website, avatar },
      { new: true }
    ).select('-password');

    res.json(user);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ─── FOLLOW / UNFOLLOW USER ──────────────────────────────
router.put('/:id/follow', auth, async (req, res) => {
  try {
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({ message: 'You cannot follow yourself' });
    }

    const userToFollow = await User.findById(req.params.id);
    const currentUser  = await User.findById(req.user._id);

    const isFollowing = currentUser.following.includes(req.params.id);

    if (isFollowing) {
      // Unfollow
      currentUser.following = currentUser.following.filter(
        id => id.toString() !== req.params.id
      );
      userToFollow.followers = userToFollow.followers.filter(
        id => id.toString() !== req.user._id.toString()
      );
    } else {
      // Follow
      currentUser.following.push(req.params.id);
      userToFollow.followers.push(req.user._id);
    }

    await currentUser.save();
    await userToFollow.save();

    res.json({ 
      isFollowing: !isFollowing,
      followers: userToFollow.followers,
      following: currentUser.following
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ─── GET SAVED POSTS ─────────────────────────────────────
router.get('/:id/saved', auth, async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .populate({
        path: 'savedPosts',
        populate: { path: 'author', select: 'username avatar' }
      });

    res.json(user.savedPosts);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ─── SEARCH USERS ────────────────────────────────────────
router.get('/search/:query', async (req, res) => {
  try {
    const users = await User.find({
      username: { $regex: req.params.query, $options: 'i' }
    })
    .select('-password')
    .limit(10);

    res.json(users);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;