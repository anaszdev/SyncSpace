const express = require('express');
const notificationController = require('../controllers/notificationController');
const authController = require('./../controllers/authController.js');
const router = express.Router();

// Only authenticated users can access
router.use(authController.protect);

// Send a notification

// Get all notifications for logged-in user
router.get('/', notificationController.getNotifications);

// Get unread notifications
router.get('/unread', notificationController.getUnreadNotifications);

// Mark as read
router.patch('/:id/read', notificationController.markAsRead);

// Delete a notification

module.exports = router;
