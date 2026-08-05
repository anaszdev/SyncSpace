const express = require('express');
const userRouter = express.Router();
const userController = require('./../controllers/userController.js');
const authController = require('./../controllers/authController.js');
const postRouter = require('./../routes/postRouter.js');
const followRouter = require('./../routes/followRouter.js');
const { uploadAvatar } = require('./../multer.js');
const { uploadUserAvatar } = require('./../controllers/userController.js');
userRouter.use('/:userId/posts', postRouter);
userRouter.use('/:userId/follow', followRouter);
userRouter.post('/signup', authController.signup);
userRouter.post('/login', authController.login);
userRouter.post('/forgetPassword', authController.forgetPassword);
userRouter.patch(
  '/uploadAvatar',
  authController.protect,
  uploadAvatar.single('avatar'),
  uploadUserAvatar
);
userRouter.use(authController.protect);
userRouter.post('/resetPassword/:code', authController.resetPassword);
userRouter.patch('/me/togglePrivate', userController.togglePrivate);
userRouter.post('/updatePassword', authController.updatePassword);
userRouter.use(authController.restrictTo('admin'));
userRouter.route('/').get(userController.getAllUsers);
userRouter.route('/:id').get(userController.getUser);
module.exports = userRouter;
