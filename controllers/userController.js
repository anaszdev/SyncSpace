const CatchAsync = require('./../utils/catchAsync.js');
const User = require('./../models/userModel.js');
const fieldsUpdate = require('./../services/fieldsUpdate.js');
exports.userDataUpdate = CatchAsync(async (req, res, next) => {
  if (req.body.password || req.body.passwordConfirm)
    return next(
      new AppError(
        'cannot change password with this route. head to auth stuff',
        401
      )
    );
  const fields = fieldsUpdate(req.body, 'name', 'email');
  const user = await User.findByIdAndUpdate(req.user.id, fields, {
    new: true,
    runValidators: true,
  });
  res.status(200).json({
    status: 'success',
    user,
  });
});
exports.uploadUserAvatar = async (req, res) => {
  // ✅ req.file comes from multer
  // ✅ req.user comes from auth middleware

  if (!req.file) {
    return res.status(400).json({ message: 'No file uploaded' });
  }
  const user = await User.findById(req.user.id);
  // ✅ THIS LINE — THIS IS THE ANSWER
  user.avatar = `/uploads/avatars/${req.file.filename}`;
  await user.save();
  res.json({
    message: 'Avatar updated',
    avatar: user.avatar,
  });
};

exports.getAllUsers = CatchAsync(async (req, res, next) => {
  const user = await User.find();
  res.status(200).json({
    status: 'success',
    user,
  });
});
exports.getUser = CatchAsync(async (req, res, next) => {
  const user = await User.findById(req.params.id);
  res.status(200).json({
    status: 'success',
    user,
  });
});
exports.togglePrivate = CatchAsync(async (req, res, next) => {
  const userId = req.user.id;
  // جلب الـ user الحالي
  const user = await User.findById(userId);
  if (!user) return next(new AppError('User not found', 404));
  // Toggle
  user.isPrivatePost = !user.isPrivatePost;
  await user.save({ validateBeforeSave: false });
  res.status(200).json({
    status: 'success',
    data: {
      isPrivatePost: user.isPrivatePost,
    },
  });
});
