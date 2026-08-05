const SavedPost = require('./../models/savedPostModel.js');
const Post = require('./../models/postModel.js');
const CatchAsync = require('./../utils/catchAsync.js');
exports.toggleSavedPost = CatchAsync(async (req, res, next) => {
  const userId = req.user.id; // من auth middleware
  const postId = req.params.postId;
  // تحقق إذا البوست موجود
  const post = await Post.findById(postId);
  if (!post) return next(new AppError('Page Not Found!', 404));
  // تحقق إذا already saved
  const existing = await SavedPost.findOne({ user: userId, post: postId });
  if (existing) {
    // إذا موجود → شيله
    await existing.deleteOne();
    return res.json({ message: 'Post removed from saved', saved: false });
  } else {
    // إذا مش موجود → خزنه
    await SavedPost.create({ user: userId, post: postId });
    return res.json({ message: 'Post saved successfully', saved: true });
  }
});
exports.getSavedPosts = CatchAsync(async (req, res, next) => {
  const userId = req.user.id;
  const savedPosts = await SavedPost.find({ user: userId })
    .sort({ savedAt: -1 })
    .populate({
      path: 'post',
      select: 'title content user createdAt',
      populate: { path: 'user', select: 'username' },
    });
  res.json(savedPosts.map((sp) => sp.post));
});
