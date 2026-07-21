const router = require('express').Router();
const {
  register,
  login,
  getUserProfile,
  followUser,
  updateProfile
} = require('../controllers/userController');

router.post('/register', register);
router.post('/login', login);
router.get('/:id', getUserProfile);
router.put('/follow/:id', followUser);
router.put('/profile/:id', updateProfile);

module.exports = router;