const CatchAsync = require('./../utils/catchAsync');
const Comment = require('./../models/commentModel');
const Post = require('./../models/postModel');
const notification = require('./../services/notification');
const AppError = require('./../utils/appError');

// ------------------- LIKE / UNLIKE COMMENT -------------------
exports.likeComment = CatchAsync(async (req, res, next) => {
  const comment = await Comment.findById(req.params.commentId).populate(
    'user',
    'username settings.notifications'
  );

  if (!comment) {
    return next(new AppError('Comment not found', 404));
  }

  const userId = req.user.id;
  const alreadyLiked = comment.reaction.likers.includes(userId);

  if (alreadyLiked) {
    // ---- UNLIKE ----
    comment.reaction.likers = comment.reaction.likers.filter(
      (id) => id.toString() !== userId
    );

    await notification.deleteNotification(comment._id);
  } else {
    // ---- LIKE ----
    comment.reaction.likers.push(userId);

    // ---- Prevent self notification ----
    if (!comment.user._id.equals(userId)) {
      // ---- MUTE CHECK ----
      if (comment.user.settings.notifications.likes) {
        await notification.sendNotification({
          sender: {
            _id: userId,
            username: req.user.username,
          },
          receiver: comment.user._id,
          type: 'likeComment',
          relatedId: comment._id,
          post: comment.post,
        });
      }
    }
  }

  comment.reaction.count = comment.reaction.likers.length;
  await comment.save();

  res.status(200).json({
    status: 'success',
    data: {
      count: comment.reaction.count,
      likers: comment.reaction.likers,
    },
  });
});

// ------------------- LIKE / UNLIKE POST -------------------
exports.likePost = CatchAsync(async (req, res, next) => {
  const post = await Post.findById(req.params.postId).populate(
    'user',
    'username settings.notifications'
  );

  if (!post) {
    return next(new AppError('Post not found', 404));
  }

  const userId = req.user.id;
  const alreadyLiked = post.likes.likers.includes(userId);

  if (alreadyLiked) {
    // ---- UNLIKE ----
    post.likes.likers = post.likes.likers.filter(
      (id) => id.toString() !== userId
    );

    await notification.deleteNotification(post._id);
  } else {
    // ---- LIKE ----
    post.likes.likers.push(userId);

    // ---- Prevent self notification ----
    if (!post.user._id.equals(userId)) {
      // ---- MUTE CHECK ----
      if (post.user.settings.notifications.likes) {
        await notification.sendNotification({
          sender: {
            _id: userId,
            username: req.user.username,
          },
          receiver: post.user._id,
          type: 'likePost',
          relatedId: post._id,
          post: post._id,
        });
      }
    }
  }

  post.likes.count = post.likes.likers.length;
  await post.save();

  res.status(200).json({
    status: 'success',
    data: {
      count: post.likes.count,
      likers: post.likes.likers,
    },
  });
});
