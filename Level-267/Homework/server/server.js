const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const path = require("path");
const http = require("http");
const crypto = require("crypto");
const { Server } = require("socket.io");
require("dotenv").config();

const authRoutes = require("./routes/auth.routes");
const postRoutes = require("./routes/post.routes");
const userRoutes = require("./routes/user.routes");
const commentRoutes = require("./routes/comment.routes");
const friendRequestRoutes = require("./routes/friendRequest.routes");
const messageRoutes = require("./routes/message.routes");

const Message = require("./models/Message");
const User = require("./models/User");
const FriendRequest = require("./models/FriendRequest");

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
});

app.use(cors());
app.use(express.json());
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

app.use("/api/auth", authRoutes);
app.use("/api/posts", postRoutes);
app.use("/api/users", userRoutes);
app.use("/api/comments", commentRoutes);
app.use("/api/friends", friendRequestRoutes);
app.use("/api/messages", messageRoutes);

// BONUS: Encryption helpers
const ENC_KEY = process.env.ENC_KEY || "a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6";
const ENC_IV = process.env.ENC_IV || "p6o5n4m3l2k1j0i9";

function encrypt(text) {
  const cipher = crypto.createCipheriv("aes-256-cbc", Buffer.from(ENC_KEY), Buffer.from(ENC_IV));
  let encrypted = cipher.update(text, "utf8", "hex");
  encrypted += cipher.final("hex");
  return encrypted;
}

function decrypt(encrypted) {
  const decipher = crypto.createDecipheriv("aes-256-cbc", Buffer.from(ENC_KEY), Buffer.from(ENC_IV));
  let decrypted = decipher.update(encrypted, "hex", "utf8");
  decrypted += decipher.final("utf8");
  return decrypted;
}

// Socket.io - online users map
const onlineUsers = new Map();

io.on("connection", (socket) => {
  console.log("Socket connected:", socket.id);

  // User joins with their userId
  socket.on("join", (userId) => {
    onlineUsers.set(userId, socket.id);
    console.log(`User ${userId} is online`);
  });

  // Greet event (classwork requirement)
  socket.on("greet", (name) => {
    console.log(`Greet event received from client: ${name}`);
    socket.emit("greetResponse", { message: `Hello, ${name}!` });
  });

  // ========== FRIEND REQUEST SOCKET EVENTS ==========

  // Send friend request via socket
  socket.on("sendFriendRequest", async (data) => {
    try {
      const { fromUserId, toUserId } = data;
      if (fromUserId === toUserId) return;

      const existing = await FriendRequest.findOne({
        $or: [
          { from: fromUserId, to: toUserId, status: "pending" },
          { from: toUserId, to: fromUserId, status: "pending" },
        ],
      });
      if (existing) return;

      const user = await User.findById(fromUserId);
      if (user.friends.includes(toUserId)) return;

      const request = await FriendRequest.create({
        from: fromUserId,
        to: toUserId,
      });
      const populated = await request.populate([
        { path: "from", select: "username email" },
        { path: "to", select: "username email" },
      ]);

      // Notify sender
      socket.emit("friendRequestSent", populated);

      // Notify receiver if online
      const receiverSocket = onlineUsers.get(toUserId);
      if (receiverSocket) {
        io.to(receiverSocket).emit("newFriendRequest", populated);
      }
    } catch (err) {
      console.error("Socket sendFriendRequest error:", err.message);
    }
  });

  // Accept friend request via socket
  socket.on("acceptFriendRequest", async (data) => {
    try {
      const { requestId, userId } = data;
      const request = await FriendRequest.findById(requestId);
      if (!request || request.to.toString() !== userId || request.status !== "pending") return;

      request.status = "accepted";
      await request.save();

      await User.findByIdAndUpdate(request.from, { $addToSet: { friends: request.to } });
      await User.findByIdAndUpdate(request.to, { $addToSet: { friends: request.from } });

      const populated = await request.populate([
        { path: "from", select: "username email" },
        { path: "to", select: "username email" },
      ]);

      // Notify accepter
      socket.emit("friendRequestAccepted", populated);

      // Notify sender if online
      const senderSocket = onlineUsers.get(request.from._id.toString());
      if (senderSocket) {
        io.to(senderSocket).emit("friendRequestAccepted", populated);
      }
    } catch (err) {
      console.error("Socket acceptFriendRequest error:", err.message);
    }
  });

  // Reject friend request via socket
  socket.on("rejectFriendRequest", async (data) => {
    try {
      const { requestId, userId } = data;
      const request = await FriendRequest.findById(requestId);
      if (!request || request.to.toString() !== userId || request.status !== "pending") return;

      request.status = "rejected";
      await request.save();

      socket.emit("friendRequestRejected", { requestId });
    } catch (err) {
      console.error("Socket rejectFriendRequest error:", err.message);
    }
  });

  // ========== MESSAGE SOCKET EVENTS ==========

  // Send message via socket (with encryption)
  socket.on("sendMessage", async (data) => {
    try {
      const { senderId, receiverId, text } = data;

      const user = await User.findById(senderId);
      if (!user || !user.friends.includes(receiverId)) return;

      // BONUS: Encrypt message before saving
      const encryptedText = encrypt(text);

      const message = await Message.create({
        sender: senderId,
        receiver: receiverId,
        text: encryptedText,
      });
      const populated = await message.populate([
        { path: "sender", select: "username" },
        { path: "receiver", select: "username" },
      ]);

      // Decrypt for sending to clients
      const decryptedMessage = populated.toObject();
      decryptedMessage.text = text;

      socket.emit("newMessage", decryptedMessage);

      const receiverSocket = onlineUsers.get(receiverId);
      if (receiverSocket) {
        io.to(receiverSocket).emit("newMessage", decryptedMessage);
      }
    } catch (err) {
      console.error("Socket sendMessage error:", err.message);
    }
  });

  // Typing indicators
  socket.on("typing", ({ senderId, receiverId }) => {
    const receiverSocket = onlineUsers.get(receiverId);
    if (receiverSocket) {
      io.to(receiverSocket).emit("userTyping", { userId: senderId });
    }
  });

  socket.on("stopTyping", ({ senderId, receiverId }) => {
    const receiverSocket = onlineUsers.get(receiverId);
    if (receiverSocket) {
      io.to(receiverSocket).emit("userStopTyping", { userId: senderId });
    }
  });

  socket.on("disconnect", () => {
    for (const [userId, socketId] of onlineUsers.entries()) {
      if (socketId === socket.id) {
        onlineUsers.delete(userId);
        console.log(`User ${userId} went offline`);
        break;
      }
    }
  });
});

// Export decrypt for use in message controller
app.locals.decrypt = decrypt;

const PORT = process.env.PORT || 5000;
const MONGO_URI =
  process.env.MONGO_URI || "mongodb://localhost:27017/level260";

mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log("MongoDB connected");
    server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  })
  .catch((err) => console.error("MongoDB connection error:", err));
