const express = require('express');
const commentRouter = express.Router({ mergeParams: true });
const commentController = require('./../controllers/commentController.js');
const authController = require('./../controllers/authController.js');
const Comment = require('./../models/commentModel.js');
const likeController = require('./../controllers/likeController.js');
const { uploadCommentImage } = require('./../multer.js');
commentRouter.route('/:id').get(commentController.getComment);
commentRouter.use(authController.protect);
commentRouter
  .route('/')
  .get(commentController.getAllComments)
  .post(
    uploadCommentImage.single('image'),
    commentController.setIds,
    commentController.createComment
  );
commentRouter
  .route('/:id')
  .delete(commentController.deleteComment)
  .patch(uploadCommentImage.single('image'), commentController.updateComment);

commentRouter.post('/:commentId/like', likeController.likeComment);
module.exports = commentRouter;
