const mongoose = require('mongoose');
const validator = require('validator');
const Comment = require('./commentModel.js');
const Notification = require('./notificationModel.js');

const postSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
    },
    content: {
      type: String,
      required: [true, 'Add Your Text!'],
    },
    images: [String],
    isDeleted: {
      type: Boolean,
      default: false,
    },
    tags: {
      type: [String],
      default: [],
    },
    likes: {
      likers: {
        type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
        default: [],
      },
      count: { type: Number, default: 0 },
    },
  },
  {
    timestamps: true,
  },
  {
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);
// postSchema.pre('save', function (next) {
//   if (this.tags && this.tags.length > 0) {
//     this.tags = this.tags.map((tag) => tag.toLowerCase());
//     next();
//   }
// });
postSchema.pre(/^find/, function (next) {
  this.find({
    isDeleted: {
      $ne: true,
    },
  });
  next();
});

postSchema.pre(/^find/, function (next) {
  if (!this.options.skipPopulate) {
    this.populate({
      path: 'user',
      select: 'name username email _id',
    });
  }
  next();
});
postSchema.pre('findOneAndDelete', async function (next) {
  const postId = this.getQuery()._id;
  await Comment.deleteMany({ post: postId });
  await Notification.deleteMany({ post: postId });
});
const Post = mongoose.model('Post', postSchema);
module.exports = Post;
