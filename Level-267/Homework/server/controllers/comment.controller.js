const Comment = require("../models/Comment");

exports.create = async (req, res) => {
  try {
    const { text } = req.body;
    const { postId } = req.params;
    const comment = await Comment.create({
      text,
      author: req.userId,
      post: postId,
    });
    const populated = await comment.populate("author", "username email");
    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getByPost = async (req, res) => {
  try {
    const comments = await Comment.find({ post: req.params.postId })
      .populate("author", "username email")
      .sort({ createdAt: -1 });
    res.json(comments);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.remove = async (req, res) => {
  try {
    const comment = await Comment.findOneAndDelete({
      _id: req.params.id,
      author: req.userId,
    });
    if (!comment)
      return res.status(404).json({ message: "Comment not found or unauthorized" });
    res.json({ message: "Comment deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
