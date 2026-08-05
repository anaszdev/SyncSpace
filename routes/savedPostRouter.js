const express = require('express');
const savedPostRouter = express.Router();
const savedPostController = require('./../controllers/savedPostController.js');
const authController = require('./../controllers/authController.js');
savedPostRouter.use(authController.protect);
savedPostRouter.post(
  '/:postId/toggleSavePost',
  savedPostController.toggleSavedPost
);
savedPostRouter.get('/savedPost', savedPostController.getSavedPosts);
module.exports = savedPostRouter;
