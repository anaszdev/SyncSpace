const Notification = require('./../models/notificationModel.js');
const CatchAsync = require('./../utils/catchAsync.js');
const AppError = require('./../utils/appError.js');

exports.getNotifications = CatchAsync(async (req, res, next) => {
  const notification = await Notification.find({ receiver: req.user.id });
  res.status(200).json({
    status: 'success',
    notification,
  });
});
exports.getUnreadNotifications = CatchAsync(async (req, res, next) => {
  const notification = await Notification.find({
    receiver: req.user.id,
    isRead: false,
  });
  res.status(200).json({
    status: 'success',
    notification,
  });
});
exports.markAsRead = CatchAsync(async (req, res, next) => {
  const notification = await Notification.findByIdAndUpdate(
    {
      _id: req.params.id,
      receiver: req.user.id,
    },
    {
      isRead: true,
    },
    {
      new: true,
    }
  );
  if (!notification) return next(new AppError('Notification not found', 404));
});
