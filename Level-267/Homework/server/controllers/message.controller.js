const crypto = require("crypto");
const Message = require("../models/Message");
const User = require("../models/User");

// Encryption helpers (same keys as server.js)
const ENC_KEY = process.env.ENC_KEY || "a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6";
const ENC_IV = process.env.ENC_IV || "p6o5n4m3l2k1j0i9";

function encrypt(text) {
  const cipher = crypto.createCipheriv("aes-256-cbc", Buffer.from(ENC_KEY), Buffer.from(ENC_IV));
  let encrypted = cipher.update(text, "utf8", "hex");
  encrypted += cipher.final("hex");
  return encrypted;
}

function decrypt(encrypted) {
  try {
    const decipher = crypto.createDecipheriv("aes-256-cbc", Buffer.from(ENC_KEY), Buffer.from(ENC_IV));
    let decrypted = decipher.update(encrypted, "hex", "utf8");
    decrypted += decipher.final("utf8");
    return decrypted;
  } catch {
    return encrypted; // Return as-is if not encrypted (old messages)
  }
}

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

    // Decrypt messages before sending
    const decrypted = messages.map((m) => {
      const obj = m.toObject();
      obj.text = decrypt(obj.text);
      return obj;
    });

    res.json(decrypted);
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

      let lastMsgObj = null;
      if (lastMessage) {
        lastMsgObj = lastMessage.toObject();
        lastMsgObj.text = decrypt(lastMsgObj.text);
      }

      conversations.push({
        friend,
        lastMessage: lastMsgObj,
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

// Send message (HTTP fallback) - with encryption
exports.send = async (req, res) => {
  try {
    const { friendId } = req.params;
    const { text } = req.body;

    const user = await User.findById(req.userId);
    if (!user.friends.includes(friendId)) {
      return res.status(403).json({ message: "You can only message friends" });
    }

    const encryptedText = encrypt(text);
    const message = await Message.create({
      sender: req.userId,
      receiver: friendId,
      text: encryptedText,
    });
    const populated = await message.populate([
      { path: "sender", select: "username" },
      { path: "receiver", select: "username" },
    ]);

    // Return decrypted to client
    const result = populated.toObject();
    result.text = text;
    res.status(201).json(result);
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
