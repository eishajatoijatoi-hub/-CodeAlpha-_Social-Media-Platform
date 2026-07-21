const router = require('express').Router();
const {
  createPost,
  getAllPosts,
  likePost,
  addComment,
  getComments,
  updatePost,
  deletePost
} = require('../controllers/postController');

// All routes
router.post('/', createPost);
router.get('/', getAllPosts);
router.put('/like/:id', likePost);
router.post('/comment/:id', addComment);
router.get('/comments/:postId', getComments);
router.put('/:id', updatePost);
router.delete('/:id', deletePost);

module.exports = router;