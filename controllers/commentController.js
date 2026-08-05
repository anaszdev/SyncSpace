const CatchAsync = require('./../utils/catchAsync');
const Comment = require('./../models/commentModel');
const buildTree = require('./../utils/buildCommentTree');
const notification = require('./../services/notification');
const Post = require('./../models/postModel');
const AppError = require('./../utils/appError');
const fs = require('fs');

// ------------------- Middleware: Set IDs -------------------
exports.setIds = (req, res, next) => {
  if (!req.body.post) req.body.post = req.params.postId;
  if (!req.body.user) req.body.user = req.user.id;
  next();
};

// ------------------- GET SINGLE COMMENT -------------------
exports.getComment = CatchAsync(async (req, res, next) => {
  const comment = await Comment.findById(req.params.id).populate(
    'user',
    'username'
  );

  if (!comment) {
    return next(new AppError('Comment not found', 404));
  }

  res.status(200).json({
    status: 'success',
    data: comment,
  });
});

// ------------------- GET ALL COMMENTS (nested tree) -------------------
exports.getAllComments = CatchAsync(async (req, res, next) => {
  const filter = req.params.postId ? { post: req.params.postId } : {};

  const comments = await Comment.find(filter)
    .sort({ createdAt: 1 })
    .populate('user', 'username');

  const tree = buildTree(comments);

  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 20;
  const skip = (page - 1) * limit;

  const paginated = tree.slice(skip, skip + limit);

  res.status(200).json({
    status: 'success',
    results: paginated.length,
    page,
    data: paginated,
  });
});

// ------------------- CREATE COMMENT / REPLY (single image) -------------------
exports.createComment = CatchAsync(async (req, res, next) => {
  let parentComment = null;

  // ---- Handle parent / root ----
  if (req.body.parent) {
    parentComment = await Comment.findById(req.body.parent).populate(
      'user',
      'username settings.notifications'
    );

    if (!parentComment) {
      return next(new AppError('Parent comment not found', 404));
    }

    req.body.root = parentComment.root || parentComment._id;
  }

  if (req.body.parent === '') req.body.parent = null;

  // ---- Add image if uploaded ----
  if (req.file) {
    req.body.image = `/uploads/comments/${req.file.filename}`;
  }

  // ---- Create comment ----
  const comment = await Comment.create(req.body);
  const populated = await comment.populate('user', 'username');

  // ---- Determine receiver ----
  let receiverUser;

  if (parentComment) {
    receiverUser = parentComment.user; // reply
  } else {
    const post = await Post.findById(req.params.postId).populate(
      'user',
      'username settings.notifications'
    );
    receiverUser = post.user; // comment
  }

  // ---- Prevent self notification ----
  if (receiverUser._id.equals(req.user.id)) {
    return res.status(201).json({
      status: 'success',
      data: populated,
    });
  }

  // ---- Mute check ----
  if (!receiverUser.settings.notifications.comments) {
    return res.status(201).json({
      status: 'success',
      data: populated,
    });
  }

  // ---- Send notification ----
  await notification.sendNotification({
    sender: {
      _id: req.user.id,
      username: req.user.username,
    },
    receiver: receiverUser._id,
    type: parentComment ? 'reply' : 'comment',
    relatedId: comment._id,
    post: comment.post,
    comment: comment.root || null,
  });

  res.status(201).json({
    status: 'success',
    data: populated,
  });
});

// ------------------- UPDATE COMMENT (single image) -------------------
exports.updateComment = CatchAsync(async (req, res, next) => {
  const comment = await Comment.findOne({
    _id: req.params.id,
    user: req.user.id,
  });

  if (!comment) {
    return next(
      new AppError('You do not have permission to edit this comment', 403)
    );
  }

  // ---- Update text ----
  if (req.body.text !== undefined) {
    comment.text = req.body.text;
  }

  // ---- Replace image if uploaded ----
  if (req.file) {
    if (comment.image) {
      const oldPath = '.' + comment.image;
      if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
    }
    comment.image = `/uploads/comments/${req.file.filename}`;
  }

  await comment.save();

  res.status(200).json({
    status: 'success',
    data: comment,
  });
});

// ------------------- DELETE COMMENT (soft delete) -------------------
exports.deleteComment = CatchAsync(async (req, res, next) => {
  const comment = await Comment.findOne({
    _id: req.params.id,
    user: req.user.id,
  });

  if (!comment) {
    return next(
      new AppError('You do not have permission to delete this comment', 403)
    );
  }

  // ---- Delete notification ----
  await notification.deleteNotification(comment._id);

  // ---- Delete image file ----
  if (comment.image) {
    const oldPath = '.' + comment.image;
    if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
  }

  await Comment.deleteOne(comment);

  res.status(200).json({
    status: 'success',
    message: 'Comment and related notifications deleted',
    data: null,
  });
});

