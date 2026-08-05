const express = require('express');
const postRouter = express.Router({ mergeParams: true });
const postController = require('./../controllers/postController.js');
const authController = require('./../controllers/authController.js');
const commentRouter = require('./../routes/commentRouter.js');
const { uploadPostImages } = require('./../multer.js');
const likeController = require('./../controllers/likeController.js');
const Post = require('./../models/postModel.js');
postRouter.get('/populare', postController.getPopulare);

postRouter.use('/:postId/comments', commentRouter);
postRouter
  .route('/')
  .get(postController.getAllPosts)
  .post(
    authController.protect,
    postController.setIds,
    uploadPostImages.array('images', 5),
    postController.createPost
  );
postRouter.route('/:id').get(postController.getPost);
postRouter.use(authController.protect);
postRouter
  .route('/:id')
  .delete(postController.deletePost)
  .patch(uploadPostImages.array('images', 5), postController.updatePost);
postRouter.post('/:postId/like', likeController.likePost);
module.exports = postRouter;
