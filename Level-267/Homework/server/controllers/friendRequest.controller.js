const FriendRequest = require("../models/FriendRequest");
const User = require("../models/User");

// Send friend request
exports.send = async (req, res) => {
  try {
    const { toUserId } = req.params;
    if (toUserId === req.userId) {
      return res.status(400).json({ message: "Cannot send request to yourself" });
    }

    const existing = await FriendRequest.findOne({
      $or: [
        { from: req.userId, to: toUserId, status: "pending" },
        { from: toUserId, to: req.userId, status: "pending" },
      ],
    });
    if (existing) {
      return res.status(400).json({ message: "Friend request already exists" });
    }

    const user = await User.findById(req.userId);
    if (user.friends.includes(toUserId)) {
      return res.status(400).json({ message: "Already friends" });
    }

    const request = await FriendRequest.create({
      from: req.userId,
      to: toUserId,
    });
    const populated = await request.populate([
      { path: "from", select: "username email" },
      { path: "to", select: "username email" },
    ]);
    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Accept friend request
exports.acceptFriendRequest = async (req, res) => {
  try {
    const request = await FriendRequest.findById(req.params.id);
    if (!request) {
      return res.status(404).json({ message: "Request not found" });
    }
    if (request.to.toString() !== req.userId) {
      return res.status(403).json({ message: "Not authorized" });
    }
    if (request.status !== "pending") {
      return res.status(400).json({ message: "Request already handled" });
    }

    request.status = "accepted";
    await request.save();

    await User.findByIdAndUpdate(request.from, {
      $addToSet: { friends: request.to },
    });
    await User.findByIdAndUpdate(request.to, {
      $addToSet: { friends: request.from },
    });

    const populated = await request.populate([
      { path: "from", select: "username email" },
      { path: "to", select: "username email" },
    ]);
    res.json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Reject friend request
exports.rejectFriendRequest = async (req, res) => {
  try {
    const request = await FriendRequest.findById(req.params.id);
    if (!request) {
      return res.status(404).json({ message: "Request not found" });
    }
    if (request.to.toString() !== req.userId) {
      return res.status(403).json({ message: "Not authorized" });
    }
    if (request.status !== "pending") {
      return res.status(400).json({ message: "Request already handled" });
    }

    request.status = "rejected";
    await request.save();

    res.json({ message: "Friend request rejected" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Get pending requests received by current user
exports.getPending = async (req, res) => {
  try {
    const requests = await FriendRequest.find({
      to: req.userId,
      status: "pending",
    })
      .populate("from", "username email")
      .sort({ createdAt: -1 });
    res.json(requests);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Get sent requests by current user
exports.getSent = async (req, res) => {
  try {
    const requests = await FriendRequest.find({
      from: req.userId,
      status: "pending",
    })
      .populate("to", "username email")
      .sort({ createdAt: -1 });
    res.json(requests);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Get friends list
exports.getFriends = async (req, res) => {
  try {
    const user = await User.findById(req.userId)
      .populate("friends", "username email age");
    res.json(user.friends);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Get friend status between current user and another user
exports.getStatus = async (req, res) => {
  try {
    const { userId } = req.params;
    const currentUser = await User.findById(req.userId);

    if (currentUser.friends.includes(userId)) {
      return res.json({ status: "friends" });
    }

    const sent = await FriendRequest.findOne({
      from: req.userId,
      to: userId,
      status: "pending",
    });
    if (sent) return res.json({ status: "sent", requestId: sent._id });

    const received = await FriendRequest.findOne({
      from: userId,
      to: req.userId,
      status: "pending",
    });
    if (received) return res.json({ status: "received", requestId: received._id });

    res.json({ status: "none" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Cancel sent friend request
exports.cancel = async (req, res) => {
  try {
    const request = await FriendRequest.findOneAndDelete({
      _id: req.params.id,
      from: req.userId,
      status: "pending",
    });
    if (!request) {
      return res.status(404).json({ message: "Request not found" });
    }
    res.json({ message: "Friend request cancelled" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
