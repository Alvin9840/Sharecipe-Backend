//後端進入點。負責讀 .env、連 MongoDB、啟動 Express、掛載 routes。

const express = require('express');
require('dotenv').config()
const { default: mongoose } = require('mongoose');
const cors = require('cors')
const path = require('path');
const { clerkMiddleware } = require('@clerk/express');
const app = express();
const port = process.env.PORT || 8000;

if (!process.env.CLERK_SECRET_KEY || !process.env.CLERK_PUBLISHABLE_KEY) {
  throw new Error('CLERK_SECRET_KEY and CLERK_PUBLISHABLE_KEY are required in backend/.env');
}

// Clerk middleware must run before route handlers so each request has verified auth state.
app.use(clerkMiddleware({
  authorizedParties: [process.env.FRONTEND_URL || 'http://localhost:3000']
}));
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json({ limit: '7mb' }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

const uri = process.env.MONGODB_URL; // Replace with your MongoDB URI and database name

async function startServer() {
  if (!uri) {
    throw new Error('MONGODB_URL is missing in backend/.env');
  }

  try {
    await mongoose.connect(uri);
    console.log("Connected to MongoDB");

    app.listen(port, () => {
      console.log(`Server running on port ${port}`);
    });
  } catch (error) {
    console.error('Failed to connect to MongoDB:', error.message);
    process.exit(1);
  }
}


// Public health route.
app.get('/', (req, res) => {
  res.json({ status: 'ok', service: 'sharecipe-api' });
});


//User Route
const userRoute = require('./routes/userRoute');
app.use('/user', userRoute);

//Post Route
const postRoute = require('./routes/postRoute');
app.use('/post', postRoute);

//Comment Route
const commentRoute = require('./routes/commentRoute');
app.use('/comment', commentRoute);

//Authenticated image uploads are served from the local uploads directory.
const uploadRoute = require('./routes/uploadRoute');
app.use('/upload', uploadRoute);


startServer();
