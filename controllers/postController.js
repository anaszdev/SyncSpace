const CatchAsync = require('./../utils/catchAsync.js');
const AppError = require('./../utils/appError.js');
const Post = require('./../models/postModel.js');
const User = require('./../models/userModel.js');
const Follow = require('./../models/followModel'); // <--- إضافة Follow
const APIFeatures = require('./../utils/apiFeatures.js');
const fieldsUpdate = require('./../services/fieldsUpdate.js');

// ======= Helper: Filter private posts using Follow collection =======
async function filterPrivatePosts(posts, viewerId) {
  // نتأكد إنو كل post.user يكون string صحيح
  const userIds = posts.map((p) => {
    if (typeof p.user === 'object' && p.user._id) return p.user._id.toString();
    return p.user.toString();
  });

  const users = await User.find({ _id: { $in: userIds } }).select(
    'settings.privacy.isPrivatePosts'
  );

  let allowedIds = [];
  if (viewerId) {
    const follows = await Follow.find({
      followerId: viewerId,
      followingId: { $in: userIds },
    }).select('followingId');

    allowedIds = follows.map((f) => f.followingId.toString());
  }

  return posts.filter((post) => {
    const postUserId =
      typeof post.user === 'object' && post.user._id
        ? post.user._id.toString()
        : post.user.toString();

    const user = users.find((u) => u._id.toString() === postUserId);
    if (!user) return false;

    if (!user.settings.privacy.isPrivatePosts) return true; // public
    if (!viewerId) return false; // guest can't see private posts
    if (allowedIds.includes(user._id.toString())) return true; // allowed follower
    if (postUserId === viewerId) return true; // owner allowed
    return false; // not allowed
  });
}

// ======= Get All Posts (Home Page) =======
exports.getAllPosts = CatchAsync(async (req, res, next) => {
  let filter = {};
  if (req.params.userId) filter = { user: req.params.userId };

  const features = new APIFeatures(Post.find(filter), req.query)
    .searchKeyword()
    .searchTag()
    .filter()
    .sort()
    .paginate();

  let posts = await features.query.lean();

  const viewerId = req.user ? req.user.id : null;
  posts = await filterPrivatePosts(posts, viewerId);

  res.status(200).json({
    status: 'success',
    results: posts.length,
    data: posts,
  });
});

// ======= Get single Post =======
exports.getPost = CatchAsync(async (req, res, next) => {
  const post = await Post.findById(req.params.id).lean();
  if (!post) return next(new AppError('Post not found', 404));

  const viewerId = req.user ? req.user.id : null;
  const filtered = await filterPrivatePosts([post], viewerId);

  if (filtered.length === 0)
    return next(new AppError('This post is private', 403));

  res.status(200).json({
    status: 'success',
    data: { post: filtered[0] },
  });
});

// ======= Get Posts by User (Profile Page) =======
exports.getPostsByUser = CatchAsync(async (req, res, next) => {
  const userId = req.params.userId;
  let posts = await Post.find({ user: userId }).lean();

  const viewerId = req.user ? req.user.id : null;
  posts = await filterPrivatePosts(posts, viewerId);

  res.status(200).json({
    status: 'success',
    results: posts.length,
    data: { posts },
  });
});

// ======= Get Popular Posts =======
exports.getPopulare = CatchAsync(async (req, res, next) => {
  const features = new APIFeatures(Post.find(), req.query)
    .search()
    .filter()
    .paginate();

  features.query = features.query.sort({ 'likes.count': -1, createdAt: -1 });
  let posts = await features.query.lean();
  const total = await Post.countDocuments();

  const viewerId = req.user ? req.user.id : null;
  posts = await filterPrivatePosts(posts, viewerId);

  res.status(200).json({
    status: 'success',
    page: Number(req.query.page) || 1,
    totalPages: Math.ceil(total / (req.query.limit || 10)),
    result: posts.length,
    data: posts,
  });
});

// ======= Set IDs for nested routes =======
exports.setIds = (req, res, next) => {
  if (!req.body.user) req.body.user = req.user.id;
  next();
};

// ======= Create Post =======
exports.createPost = CatchAsync(async (req, res, next) => {
  const images = req.files
    ? req.files.map((file) => `/uploads/posts/${file.filename}`)
    : [];
  const post = await Post.create({
    text: req.body.text,
    images,
    user: req.user.id,
  });
  res.status(200).json({
    status: 'success',
    data: { post },
  });
});

// ======= Delete Post =======
exports.deletePost = CatchAsync(async (req, res, next) => {
  const deletedPost = await Post.findOneAndDelete(
    { _id: req.params.id, user: req.user.id },
    { active: false }
  );
  if (!deletedPost)
    return next(
      new AppError('You Do Not Have Permission To Perform This Action', 401)
    );
  res.status(200).json({
    status: 'success',
    message: 'The Post Was Deleted!',
    data: null,
  });
});

// ======= Update Post =======
exports.updatePost = CatchAsync(async (req, res, next) => {
  const post = await Post.findOne({
    _id: req.params.id,
    user: req.user.id,
  });

  if (!post) {
    return next(
      new AppError('You do not have permission to update this post', 403)
    );
  }

  // ✅ 1. update text/content fields
  if (req.body.text !== undefined) {
    post.text = req.body.text;
  }

  // ✅ 2. remove selected images
  if (req.body.removeImages) {
    const removeImages = Array.isArray(req.body.removeImages)
      ? req.body.removeImages
      : [req.body.removeImages];

    removeImages.forEach((img) => {
      const imgPath = '.' + img;
      if (fs.existsSync(imgPath)) {
        fs.unlinkSync(imgPath);
      }
      post.images = post.images.filter((i) => i !== img);
    });
  }

  // ✅ 3. add new uploaded images
  if (req.files && req.files.length > 0) {
    const newImages = req.files.map(
      (file) => `/uploads/posts/${file.filename}`
    );
    post.images.push(...newImages);
  }

  await post.save();

  res.status(200).json({
    status: 'success',
    post,
  });
});
