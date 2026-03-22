const Message = require("../models/Message");
const User = require("../models/User");

// Get conversation between two users
exports.getConversation = async (req, res) => {
  try {
    const { friendId } = req.params;
    const user = await User.findById(req.userId);
    if (!user.friends.includes(friendId)) {
      return res.status(403).json({ message: "You can only message friends" });
    }

    const messages = await Message.find({
      $or: [
        { sender: req.userId, receiver: friendId },
        { sender: friendId, receiver: req.userId },
      ],
    })
      .populate("sender", "username")
      .populate("receiver", "username")
      .sort({ createdAt: 1 });

    res.json(messages);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Get conversations list (last message with each friend)
exports.getConversations = async (req, res) => {
  try {
    const user = await User.findById(req.userId).populate("friends", "username email");

    const conversations = [];
    for (const friend of user.friends) {
      const lastMessage = await Message.findOne({
        $or: [
          { sender: req.userId, receiver: friend._id },
          { sender: friend._id, receiver: req.userId },
        ],
      }).sort({ createdAt: -1 });

      const unreadCount = await Message.countDocuments({
        sender: friend._id,
        receiver: req.userId,
        read: false,
      });

      conversations.push({
        friend,
        lastMessage,
        unreadCount,
      });
    }

    conversations.sort((a, b) => {
      const aTime = a.lastMessage?.createdAt || 0;
      const bTime = b.lastMessage?.createdAt || 0;
      return new Date(bTime) - new Date(aTime);
    });

    res.json(conversations);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Send message (HTTP fallback)
exports.send = async (req, res) => {
  try {
    const { friendId } = req.params;
    const { text } = req.body;

    const user = await User.findById(req.userId);
    if (!user.friends.includes(friendId)) {
      return res.status(403).json({ message: "You can only message friends" });
    }

    const message = await Message.create({
      sender: req.userId,
      receiver: friendId,
      text,
    });
    const populated = await message.populate([
      { path: "sender", select: "username" },
      { path: "receiver", select: "username" },
    ]);
    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Mark messages as read
exports.markRead = async (req, res) => {
  try {
    const { friendId } = req.params;
    await Message.updateMany(
      { sender: friendId, receiver: req.userId, read: false },
      { read: true }
    );
    res.json({ message: "Marked as read" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
