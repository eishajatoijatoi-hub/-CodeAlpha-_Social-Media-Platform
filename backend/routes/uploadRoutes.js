const router = require('express').Router();
const { upload } = require('../config/cloudinary');

router.post('/', upload.single('image'), (req, res) => {
  try {
    res.json({
      success: true,
      imageUrl: req.file.path
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

module.exports = router;