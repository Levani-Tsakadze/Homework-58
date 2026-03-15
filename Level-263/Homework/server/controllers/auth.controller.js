const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

const SECRET = process.env.JWT_SECRET || "supersecretkey";

const generateToken = (user) =>
  jwt.sign({ id: user._id }, SECRET, { expiresIn: "7d" });

// Register
exports.signup = async (req, res) => {
  try {
    const { username, email, password, age } = req.body;

    const exists = await User.findOne({ $or: [{ email }, { username }] });
    if (exists)
      return res.status(400).json({ message: "User already exists" });

    const hashed = await bcrypt.hash(password, 10);
    const user = await User.create({
      username,
      email,
      password: hashed,
      age,
    });

    const token = generateToken(user);
    res.status(201).json({
      token,
      user: { _id: user._id, username: user.username, email: user.email, age: user.age },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Login
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: "Invalid credentials" });

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(400).json({ message: "Invalid credentials" });

    const token = generateToken(user);
    res.json({
      token,
      user: { _id: user._id, username: user.username, email: user.email, age: user.age },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Autologin — verify token and return user
exports.autologin = async (req, res) => {
  try {
    const user = await User.findById(req.userId).select("-password");
    if (!user) return res.status(404).json({ message: "User not found" });

    res.json({ user });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Logout (client-side removes token, server acknowledges)
exports.logout = (req, res) => {
  res.json({ message: "Logged out successfully" });
};
