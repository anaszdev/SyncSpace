const util = require('util');
const CatchAsync = require('./../utils/catchAsync.js');
const AppError = require('./../utils/appError.js');
const jwt = require('jsonwebtoken');
const User = require('./../models/userModel.js');
const crypto = require('crypto');
const sendEmail = require('./../utils/nodemailer.js');
const signToken = (oId) => {
  return jwt.sign({ id: oId }, process.env.JWT_SECRET, {
    // Yoooou Shoooouud Type return
    expiresIn: process.env.JWT_EXPIRATION,
  });
};

exports.signup = CatchAsync(async (req, res, next) => {
  const user = await User.create(req.body);
  const token = signToken(user._id);
  res.status(200).json({
    status: 'success',
    data: {
      user,
      token,
    },
  });
});
exports.login = CatchAsync(async (req, res, next) => {
  const { email, password } = req.body;

  //1) Check If Email And Password Exists
  if (!email || !password)
    return next(new AppError('Please Provide Password And Email'));
  //2) Checl If User Exists And Password Is Correct
  const verifiedUser = await User.findOne({ email }).select('+password'); //Find User With Specified Email
  //select('+password'). if its select false in schema.. that select true it in this declare
  if (!verifiedUser)
    return next(new AppError('There is no user with that email'));

  const correct = await verifiedUser.isPasswordMatch(
    password,
    verifiedUser.password
  );
  if (!correct) return next(new AppError('The Password Is Incorrect!!'));
  const token = signToken(verifiedUser._id);
  res.status(200).json({
    status: 'success',
    data: {
      token,
      verifiedUser,
    },
  });
});
exports.protect = CatchAsync(async (req, res, next) => {
  //1) Get Token From User (If Exists)
  let token;
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    token = req.headers.authorization.split(' ')[1];
  }
  console.log(req.headers.authorization);
  if (!token) return next(new AppError('Please insert token', 404));
  //Verfication Token
  const decoded = await jwt.verify(token, process.env.JWT_SECRET);

  //3) check if user still exists
  const currentUser = await User.findById(decoded.id);
  if (!currentUser) return next(new AppError('User Is Not Found!!', 404));

  //4) Check if user change password
  if (currentUser.isPasswordChanged(decoded.iat))
    return next(
      new AppError('The Password Has Changed. Please Re Login..', 401)
    );
  req.user = currentUser;
  console.log(req.user.id);
  next();
});
exports.restrictTo = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return next(
        new AppError('You Do Not Have Permission To Perform This Action', 404)
      );
    }
    next();
  };
};
exports.updatePassword = CatchAsync(async (req, res, next) => {
  //1) Get User From Collection
  const user = await User.findById(req.user.id).select('+password');
  //2) Check If Posted Password Is Correct
  if (!(await user.isPasswordMatch(req.body.currentPassword, user.password)))
    return next(new AppError('Current Password Is Incorrect', 401));
  user.password = req.body.password;
  user.passwordConfirm = req.body.passwordConfirm;
  await user.save();
  const token = signToken(user.id);
  res.status(200).json({
    status: 'success',
    user,
    token,
  });
});
exports.forgetPassword = CatchAsync(async (req, res, next) => {
  //1) Get User Based On Email
  const user = await User.findOne({ email: req.body.email });
  if (!user)
    return next(new AppError('There Is Not Account With This Id', 404));
  //2) Generate 6 Digit Code
  const resetCode = await user.generatePasswordResetCode();
  await user.save({ validateBeforeSave: false }); //Save The Reset Code In User Schema. And Disable Validators
  await sendEmail({
    email: user.email,
    subject: 'Validation Code',
    message: `Take This Password Reset Code ${resetCode}`,
  });
  res.status(200).json({
    status: 'success',
    provider: 'password reset code have been send. check mailtrap please',
  });
  return next();
});
exports.resetPassword = CatchAsync(async (req, res, next) => {
  //1) Hash The Posted Reset Code. Because The Saved Password Reset Code Is Hashed. So Both Equals
  const hashedResetCode = crypto
    .createHash('sha256')
    .update(req.params.code) //We Send Code In Param
    .digest('hex');
  //2) Checking If Posted Code Is Correct By Find User By passwordResetCode
  const user = await User.findOne({
    passwordResetCode: hashedResetCode,
    passwordResetCodeExpires: { $gte: Date.now() }, //Checking If Code Is Not Expired
  });
  if (!user) return next(new AppError('The Code Is Incorrect', 404));
  //3) Setting Password
  user.password = req.body.password;
  user.passwordConfirm = req.body.passwordConfirm;
  user.passwordResetCode = undefined;
  user.passwordResetCodeExpires = undefined;
  await user.save(); //Save After Change
  //4) Creating JWT Token (Each Time Password Changed We Have To Create New JWT Token)
  const token = signToken(user.id);

  res.status(200).json({
    status: 'success',
    data: {
      user,
      token,
    },
  });
});
