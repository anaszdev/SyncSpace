const User = require('./../models/userModel.js');
const CatchAsync = require('./../utils/catchAsync.js');

// ---------------------------
// Toggle Notifications
// ---------------------------
exports.updateNotifications = CatchAsync(async (req, res) => {
  const { likes, comments, followers } = req.body;

  const user = await User.findByIdAndUpdate(
    req.user.id,
    {
      'settings.notifications.likes': likes,
      'settings.notifications.comments': comments,
      'settings.notifications.followers': followers,
    },
    { new: true }
  );
  res.json({
    message: 'Notifications updated',
    notifications: user.settings.notifications,
  });
});

// ---------------------------
// Toggle Privacy Settings
// ---------------------------
exports.updatePrivacy = CatchAsync(async (req, res) => {
  const { postsPublic, profileVisible } = req.body;

  const user = await User.findByIdAndUpdate(
    req.user.id,
    {
      'settings.privacy.postsPublic': postsPublic,
      'settings.privacy.profileVisible': profileVisible,
    },
    { new: true }
  );
  res.json({
    message: 'Privacy settings updated',
    privacy: user.settings.privacy,
  });
});
