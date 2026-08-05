// middlewares/upload.js
const multer = require('multer');
const path = require('path');

const createStorage = (folder) =>
  multer.diskStorage({
    destination: `uploads/${folder}`,
    filename: (req, file, cb) => {
      const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
      cb(null, unique + path.extname(file.originalname));
    },
  });

exports.uploadAvatar = multer({
  storage: createStorage('avatars'),
  limits: { fileSize: 2 * 1024 * 1024 },
});

exports.uploadPostImages = multer({
  storage: createStorage('posts'),
  limits: { fileSize: 5 * 1024 * 1024 },
});

exports.uploadCommentImage = multer({
  storage: createStorage('comments'),
  limits: { fileSize: 3 * 1024 * 1024 },
});
