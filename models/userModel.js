const mongoose = require('mongoose');
const validator = require('validator');
const bcrypt = require('bcrypt');
const crypto = require('crypto');

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      maxLength: 8,
      required: [true, 'Please Insert The Password'],
    },
    password: {
      type: String,
      required: [true, 'Please Insert Password'],
      minLength: 8,
      maxLength: 16,
      select: false,
    },
    passwordConfirm: {
      type: String,
      required: true,
      validate: {
        validator: function (el) {
          return el === this.password;
        },
      },
    },
    email: {
      type: String,
      unique: true,
      trim: true,
      lowercase: true,
      validate: [validator.isEmail, 'Please Insert Invalid Email'],
    },
    role: {
      type: String,
      enum: ['user', 'moderator', 'admin'],
      default: 'user',
    },
    savedPosts: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Post' }],
    active: {
      type: Boolean,
      default: true,
    },
    passwordChangedAt: Date,
    passwordResetCode: String,
    passwordResetCodeExpires: Date,

    // 🔹 Minimal patch: private posts toggle
    settings: {
      notifications: {
        likes: { type: Boolean, default: true },
        comments: { type: Boolean, default: true },
        posts: { type: Boolean, default: true },
      },
      privacy: {
        isPrivatePublic: { type: Boolean, default: true },
        isPrivatePosts: { type: Boolean, default: true },
      },
    },
  },
  {
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// ======= باقي الـ pre/post/hooks والـ methods مثل ما هم ======= //

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  this.passwordConfirm = undefined;
  next();
});

// 🔹 Virtual: followers (Follow collection منفصلة)

userSchema.pre('save', function (next) {
  if (!this.isModified('password') || this.isNew) return next();
  this.passwordChangedAt = Date.now() - 1000;
  next();
});

userSchema.methods.isPasswordMatch = async function (
  candinatedPassword,
  userPassword
) {
  return await bcrypt.compare(candinatedPassword, userPassword);
};

userSchema.methods.isPasswordChanged = function (tokenIat) {
  if (this.passwordChangedAt) {
    const intPc = parseInt(this.passwordChangedAt.getTime() / 1000, 10);
    return tokenIat < intPc;
  }
  return false;
};

userSchema.methods.generatePasswordResetCode = function () {
  const resetCode = crypto.randomBytes(32).toString('hex');
  this.passwordResetCode = crypto
    .createHash('sha256')
    .update(resetCode)
    .digest('hex');
  this.passwordResetCodeExpires = Date.now() + 10 * 60 * 1000;
  return resetCode;
};

const User = mongoose.model('User', userSchema);
module.exports = User;
