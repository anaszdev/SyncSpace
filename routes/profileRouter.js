const express = require('express');
const profileRouter = express.Router();
const profileController = require('./../controllers/profileController');
const authController = require('./../controllers/authController');
profileRouter.use(authController.protect);
profileRouter
  .route('/me')
  .get(profileController.getMyProfile)
  .post(profileController.setIds, profileController.createMyProfile)
  .patch(profileController.updateMyProfile);

// Public routes
profileRouter.get('/', profileController.getAllProfiles);
profileRouter.get('/:userId', profileController.getProfile);

// Protected routes

module.exports = profileRouter;
