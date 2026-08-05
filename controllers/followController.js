const Follow = require('./../models/followModel.js');
const CatchAsync = require('./../utils/catchAsync.js');
const AppError = require('./../utils/appError.js');
const notification = require('./../services/notification.js');
const Notification = require('./../models/notificationModel.js');
exports.followUser = CatchAsync(async (req, res, next) => {
  const followerId = req.user.id; // from auth middleware
  const followingId = req.params.userId;
  if (followerId.toString() === followingId)
    return next(new AppError('You Cannot Follow Your Self'));
  const result = await Follow.updateOne(
    { followerId, followingId },
    { $setOnInsert: { createdAt: new Date() } },
    { upsert: true }
  );
  if (result.upsertedCount === 1)
    await notification.sendNotification(
      {
        _id: req.user.id,
        username: req.user.username,
      },
      followingId,
      'follow'
    );
  res.status(200).json({ success: true, message: 'Followed!' });
});
// Unfollow User
exports.unfollowUser = CatchAsync(async (req, res, next) => {
  const followerId = req.user.id;
  const followingId = req.params.userId;
  const result = await Follow.deleteOne({ followerId, followingId });
  if (result.deletedCount > 0)
    await Notification.findOneAndDelete({
      sender: followerId,
      receiver: followingId,
      type: 'follow',
    });
  res.status(200).json({ success: true, message: 'Unfollowed!' });
});
// Get followers of a user
exports.getFollowers = CatchAsync(async (req, res) => {
  const userId = req.params.userId;
  const followers = await Follow.find({ followingId: userId }).populate(
    'followerId',
    'username name'
  );
  res.status(200).json({ count: followers.length, followers });
});
// Get following list of a user
exports.getFollowing = CatchAsync(async (req, res, next) => {
  const userId = req.params.userId;

  const following = await Follow.find({ followerId: userId }).populate(
    'followingId',
    'username name'
  );
  res.status(200).json({ count: following.length, following });
});
// Check if current user follows another user
exports.isFollowing = CatchAsync(async (req, res, next) => {
  const followerId = req.user.id;
  const followingId = req.params.userId;
  const exists = await Follow.exists({ followerId, followingId });
  res.status(200).json({ isFollowing: !!exists });
});
