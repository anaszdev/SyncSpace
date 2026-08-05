const mongoose = require('mongoose');
const commentSchema = new mongoose.Schema({
  text: { type: String, required: true },
  media: String,
  post: { type: mongoose.Schema.Types.ObjectId, ref: 'Post', required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  parent: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Comment',
    default: null,
  }, // null = top-level
  root: {
    type: mongoose.Schema.Types.ObjectId,
    default: null,
  },
  reaction: {
    likers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    count: { type: Number, default: 0 },
  },
  createdAt: { type: Date, default: Date.now },
});

commentSchema.pre(/^find/, function (next) {
  this.populate({
    path: 'user',
    select: 'username avatar',
  });
  next();
});
commentSchema.pre('findOneAndDelete', async function () {
  const commentId = this.getQuery()._id;
  await Comment.deleteMany({ root: commentId });
  await Comment.deleteOne({ parent: commentId });
  await Notification.deleteMany({ root: commentId });
  await Notification.deleteOne({ parent: commentId });
});
const Comment = mongoose.model('Comment', commentSchema);
module.exports = Comment;
