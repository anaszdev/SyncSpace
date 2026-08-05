const express = require('express');
const followController = require('./../controllers/followController.js');
const followRouter = express.Router({ mergeParams: true });
const authController = require('./../controllers/authController.js');
followRouter.use(authController.protect);
// follow user
followRouter.post('/follow', followController.followUser);
// unfollow
followRouter.delete('/unfollow', followController.unfollowUser);
// get followers
followRouter.get('/followers', followController.getFollowers);
// get following
followRouter.get('/following', followController.getFollowing);
// check if following
followRouter.get('/is-following', followController.isFollowing);

module.exports = followRouter;
