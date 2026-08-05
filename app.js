const express = require('express');
const app = express();
const postRouter = require('./routes/postRouter.js');
const userRouter = require('./routes/userRouter.js');
const commentRouter = require('./routes/commentRouter.js');
const errorController = require('./controllers/errorController.js');
const savedPostRouter = require('./routes/savedPostRouter.js');
const followRouter = require('./routes/followRouter.js');
const profileRouter = require('./routes/profileRouter.js');
const notificationRouter = require('./routes/notificationRouter.js');
const settingsRouter = require('./routes/settingsRouter.js');
const helmet = require('helmet');
const sanitize = require('sanitize');
const limit = require('express-rate-limit');
const mongoSanitize = require('express-mongo-sanitize');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
// Basic Parsers //
app.use(express());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
// Security Headers //
app.use(helmet());
// Rate Limiting //
const globalLimiting = limit({
  windowMs: 15 * 60 * 1000,
  max: 300,
});
app.use(globalLimiting);
const authLimiting = limit({
  windowMs: 15 * 60 * 1000,
  max: 10,
});
app.use('/users', authLimiting);

// No-Sql Injection Protection //

app.use(morgan());
app.use(express.json());
// For Uploading Image
app.use('/uploads', express.static('uploads'));
app.use('/api/v1/users', userRouter);
app.use('/api/v1/posts', postRouter);
app.use('/api/v1/comments', commentRouter);
app.use('/api/v1/savedPosts', savedPostRouter);
app.use('/api/v1/follow', followRouter);
app.use('/api/v1/profile', profileRouter);
app.use('/api/v1/notifications', notificationRouter);
app.use('/api/v1/settings', settingsRouter);
// Handling Errors //
app.use(errorController);
module.exports = app;
