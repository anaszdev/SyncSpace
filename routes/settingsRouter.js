const express = require('express');
const settingsRouter = express.Router();
const authController = require('./../controllers/authController.js');
const settingsController = require('./../controllers/settingsController.js');
settingsRouter.use(authController.protect);
settingsRouter.patch('/notifications', settingsController.updateNotifications);
settingsRouter.patch('/privacy', settingsController.updatePrivacy);

module.exports = settingsRouter;
