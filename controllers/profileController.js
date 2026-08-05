const User = require('./../models/userModel');
const Profile = require('./../models/profileModel');
const CatchAsync = require('./../utils/catchAsync');
const AppError = require('./../utils/appError');
const fieldsUpdate = require('./../services/fieldsUpdate');

// ------------------- GET ANOTHER USER PROFILE -------------------
exports.getProfile = CatchAsync(async (req, res, next) => {
  const profile = await Profile.findOne({ user: req.params.userId }).populate(
    'user',
    'username avatar birthDate joinAt settings.privacy role'
  );

  if (!profile) {
    return next(new AppError('Profile not found', 404));
  }

  const isOwner = profile.user._id.equals(req.user.id);
  const isAdmin = req.user.role === 'admin';

  // ---- PRIVACY CHECK ----
  if (profile.user.settings.privacy.isPrivatePublic && !isOwner && !isAdmin) {
    return next(new AppError('This profile is private', 403));
  }

  res.status(200).json({
    status: 'success',
    profile,
  });
});

// ------------------- GET ALL PROFILES -------------------
exports.getAllProfiles = CatchAsync(async (req, res, next) => {
  const profiles = await Profile.find().populate('user', 'username avatar');

  if (!profiles || profiles.length === 0) {
    return next(new AppError('No profiles found', 404));
  }

  res.status(200).json({
    status: 'success',
    results: profiles.length,
    profiles,
  });
});

// ------------------- GET MY PROFILE -------------------
exports.getMyProfile = CatchAsync(async (req, res, next) => {
  const profile = await Profile.findOne({ user: req.user.id }).populate(
    'user',
    'username avatar birthDate joinAt settings.privacy'
  );

  if (!profile) {
    return next(new AppError('Profile not found', 404));
  }

  res.status(200).json({
    status: 'success',
    profile,
  });
});

// ------------------- Middleware: Set user ID -------------------
exports.setIds = (req, res, next) => {
  if (!req.body.user) req.body.user = req.user.id;
  next();
};

// ------------------- CREATE MY PROFILE -------------------
exports.createMyProfile = CatchAsync(async (req, res, next) => {
  const existingProfile = await Profile.findOne({ user: req.user.id });

  if (existingProfile) {
    return next(
      new AppError('Profile already exists, use update instead', 400)
    );
  }

  const profile = await Profile.create({
    ...req.body,
    user: req.user.id,
  });

  res.status(201).json({
    status: 'success',
    profile,
  });
});

// ------------------- UPDATE MY PROFILE -------------------
exports.updateMyProfile = CatchAsync(async (req, res, next) => {
  const fields = fieldsUpdate(req.body, 'bio', 'location', 'website');

  const profile = await Profile.findOneAndUpdate(
    { user: req.user.id },
    fields,
    {
      new: true,
      runValidators: true,
    }
  );

  if (!profile) {
    return next(new AppError('Profile not found', 404));
  }

  res.status(200).json({
    status: 'success',
    profile,
  });
});
