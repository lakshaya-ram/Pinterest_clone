const mongoose = require('mongoose');
const Post = require('./models/Post');
const User = require('./models/User');
require('dotenv').config();

const samplePosts = [
  { title: "Beautiful Sunset", category: "Nature", description: "Golden hour magic", imageUrl: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=500" },
  { title: "Modern Architecture", category: "Architecture", description: "Clean lines and glass", imageUrl: "https://images.unsplash.com/photo-1486325212027-8081e485255e?w=500" },
  { title: "Delicious Pasta", category: "Food", description: "Homemade Italian pasta", imageUrl: "https://images.unsplash.com/photo-1555949258-eb67b1ef0ceb?w=500" },
  { title: "Paris Streets", category: "Travel", description: "Walking in Paris", imageUrl: "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=500" },
  { title: "Abstract Art", category: "Art", description: "Colorful expression", imageUrl: "https://images.unsplash.com/photo-1541961017774-22349e4a1262?w=500" },
  { title: "Fashion Week", category: "Fashion", description: "Latest trends 2024", imageUrl: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=500" },
  { title: "Mountain Trek", category: "Nature", description: "High altitude adventure", imageUrl: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=500" },
  { title: "Tokyo Nights", category: "Travel", description: "City lights in Japan", imageUrl: "https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?w=500" },
  { title: "Street Food", category: "Food", description: "Best street eats", imageUrl: "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=500" },
  { title: "Tech Setup", category: "Technology", description: "Clean desk setup", imageUrl: "https://images.unsplash.com/photo-1593640408182-31c228dfd73b?w=500" },
  { title: "Jazz Concert", category: "Music", description: "Live music vibes", imageUrl: "https://images.unsplash.com/photo-1514320291840-2e0a9bf2a9ae?w=500" },
  { title: "Football Match", category: "Sports", description: "Game day energy", imageUrl: "https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=500" },
];

const seedDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ MongoDB Connected');

    let demoUser = await User.findOne({ email: 'demo@pinboard.com' });
    if (!demoUser) {
      demoUser = await User.create({
        username: 'demo_user',
        email: 'demo@pinboard.com',
        password: 'Demo1234',
      });
      console.log('✅ Demo user created');
    }

    await Post.deleteMany({ author: demoUser._id });
    console.log('🗑️ Old posts cleared');

    const posts = samplePosts.map(p => ({ ...p, author: demoUser._id }));
    await Post.insertMany(posts);
    console.log('✅ 12 sample posts added!');

    mongoose.connection.close();
    console.log('🎉 Database seeded successfully!');
  } catch (err) {
    console.error('❌ Error:', err.message);
    process.exit(1);
  }
};

seedDB();