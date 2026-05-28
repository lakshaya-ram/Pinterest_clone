const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema({
  user: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User',
    required: true
  },
  text: { 
    type: String, 
    required: true 
  },
  createdAt: { 
    type: Date, 
    default: Date.now 
  }
});

const postSchema = new mongoose.Schema({
  title: { 
    type: String, 
    required: true,
    trim: true
  },
  description: { 
    type: String,
    default: ''
  },
  imageUrl: { 
    type: String, 
    required: true 
  },
  category: { 
    type: String, 
    default: 'General',
    enum: ['General','Nature','Architecture','Food',
           'Travel','Art','Fashion','Technology','Music','Sports']
  },
  tags: [{ 
    type: String 
  }],
  author: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User',
    required: true
  },
  likes: [{ 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User' 
  }],
  saves: [{ 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User' 
  }],
  comments: [commentSchema],
  views: {
    type: Number,
    default: 0
  }
}, { timestamps: true });

// Search index
postSchema.index({ title: 'text', description: 'text', tags: 'text' });

module.exports = mongoose.model('Post', postSchema);