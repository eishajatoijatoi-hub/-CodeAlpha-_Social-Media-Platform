const Post = require('../models/Post');
const Comment = require('../models/Comment');

// @desc    Create Post
exports.createPost = async (req, res) => {
  try {
    const { userId, content, image } = req.body;
    const post = new Post({ userId, content, image });
    await post.save();
    res.status(201).json({ success: true, post });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get All Posts
exports.getAllPosts = async (req, res) => {
  try {
    const posts = await Post.find()
      .populate('userId', 'username profilePic')
      .populate('likes', 'username')
      .sort({ createdAt: -1 });
    
    const postsWithComments = await Promise.all(posts.map(async (post) => {
      const commentsCount = await Comment.countDocuments({ postId: post._id });
      return { ...post._doc, commentsCount };
    }));

    res.json({ success: true, posts: postsWithComments });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Like/Unlike Post
exports.likePost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found' });

    const userId = req.body.userId;
    const isLiked = post.likes.includes(userId);

    if (isLiked) {
      await Post.findByIdAndUpdate(req.params.id, { $pull: { likes: userId } });
      res.json({ message: 'Post unliked' });
    } else {
      await Post.findByIdAndUpdate(req.params.id, { $push: { likes: userId } });
      res.json({ message: 'Post liked' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Add Comment
exports.addComment = async (req, res) => {
  try {
    const { userId, text } = req.body;
    const comment = new Comment({ postId: req.params.id, userId, text });
    await comment.save();
    res.status(201).json({ success: true, comment });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get Comments
exports.getComments = async (req, res) => {
  try {
    const comments = await Comment.find({ postId: req.params.postId })
      .populate('userId', 'username profilePic')
      .sort({ createdAt: -1 });
    res.json({ success: true, comments });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc Update Post
exports.updatePost = async (req, res) => {
  try {
    const { userId, content } = req.body;

    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    if (post.userId.toString() !== userId) {
      return res.status(403).json({ message: "Unauthorized" });
    }

    post.content = content;
    await post.save();

    res.json({
      success: true,
      message: "Post updated successfully",
      post
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};


// @desc Delete Post
exports.deletePost = async (req, res) => {
  try {
    const { userId } = req.body;

    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    if (post.userId.toString() !== userId) {
      return res.status(403).json({ message: "Unauthorized" });
    }

    await Comment.deleteMany({ postId: post._id });
    await Post.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: "Post deleted successfully"
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};