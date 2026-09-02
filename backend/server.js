require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");

const app = express();
app.use(express.json());
app.use(cors());

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || process.env.MONGODB_URI;
const JWT_SECRET = process.env.JWT_SECRET || "quizmaker_secret_key_123";

// Seed Superadmin account on database connection
async function seedSuperAdmin() {
  try {
    const adminEmail = "allen@admin.com";
    const existing = await User.findOne({ email: adminEmail });
    const passwordHash = await bcrypt.hash("admin@123", 10);
    if (!existing) {
      await User.create({
        firstName: "Allen",
        lastName: "Admin",
        email: adminEmail,
        passwordHash,
        role: "admin",
      });
      console.log("Superadmin account seeded successfully (allen@admin.com)");
    } else {
      existing.passwordHash = passwordHash;
      existing.role = "admin";
      await existing.save();
      console.log("Superadmin account updated (allen@admin.com)");
    }
  } catch (err) {
    console.error("Error seeding superadmin account:", err);
  }
}

// Connect to MongoDB Atlas
if (MONGO_URI) {
  mongoose
    .connect(MONGO_URI)
    .then(() => {
      console.log("Backend connected to MongoDB Atlas");
      seedSuperAdmin();
    })
    .catch((err) => console.error("MongoDB Atlas connection error:", err));
} else {
  console.warn("Warning: MONGO_URI is missing in backend .env");
}

// Schemas & Models
const UserSchema = new mongoose.Schema({
  firstName: { type: String, required: true },
  lastName: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ["user", "admin"], default: "user" },
  createdAt: { type: Date, default: Date.now },
});

const QuestionSchema = new mongoose.Schema({
  prompt: String,
  optionA: String,
  optionB: String,
  optionC: String,
  optionD: String,
  correctOption: String,
});

const QuizSchema = new mongoose.Schema({
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  title: { type: String, required: true },
  description: String,
  timerSeconds: { type: Number, default: 15 },
  isPublic: { type: Boolean, default: true },
  isDefault: { type: Boolean, default: false },
  topic: String,
  questions: [QuestionSchema],
  createdAt: { type: Date, default: Date.now },
});

const GamePlayerSchema = new mongoose.Schema({
  name: String,
  score: { type: Number, default: 0 },
  correctCount: { type: Number, default: 0 },
  incorrectCount: { type: Number, default: 0 },
});

const GameRoomSchema = new mongoose.Schema({
  pin: { type: String, required: true, unique: true },
  quizId: { type: mongoose.Schema.Types.ObjectId, ref: "Quiz" },
  hostId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  maxPlayers: { type: Number, default: 10 },
  isActive: { type: Boolean, default: true },
  players: [GamePlayerSchema],
  pendingPlayers: [GamePlayerSchema],
  createdAt: { type: Date, default: Date.now },
});

const SiteVisitSchema = new mongoose.Schema({
  createdAt: { type: Date, default: Date.now },
});

const User = mongoose.model("User", UserSchema);
const Quiz = mongoose.model("Quiz", QuizSchema);
const GameRoom = mongoose.model("GameRoom", GameRoomSchema);
const SiteVisit = mongoose.model("SiteVisit", SiteVisitSchema);

// Auth Routes
app.post("/api/auth/signup", async (req, res) => {
  try {
    const { firstName, lastName, email, password } = req.body;
    const existing = await User.findOne({ email });
    if (existing) return res.status(400).json({ message: "User already exists" });

    const passwordHash = await bcrypt.hash(password, 10);
    const role = email === "allen@admin.com" ? "admin" : "user";
    const user = await User.create({ firstName, lastName, email, passwordHash, role });

    const token = jwt.sign({ userId: user._id, role: user.role }, JWT_SECRET, { expiresIn: "7d" });
    res.json({ token, user: { id: user._id, firstName, lastName, email, role } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: "Invalid email or password" });

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) return res.status(400).json({ message: "Invalid email or password" });

    const token = jwt.sign({ userId: user._id, role: user.role }, JWT_SECRET, { expiresIn: "7d" });
    res.json({ token, user: { id: user._id, firstName: user.firstName, lastName: user.lastName, email, role: user.role } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// JWT Authentication Middleware
function authenticateToken(req, res, next) {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];
  if (!token) return res.status(401).json({ message: "No token provided" });

  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err) return res.status(403).json({ message: "Invalid or expired token" });
    req.user = decoded; // { userId, role }
    next();
  });
}

// Quiz Routes
app.get("/api/quizzes", async (req, res) => {
  try {
    const quizzes = await Quiz.find({ isPublic: true }).sort({ createdAt: -1 });
    res.json(quizzes);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/api/quizzes/mine", authenticateToken, async (req, res) => {
  try {
    const quizzes = await Quiz.find({ ownerId: req.user.userId }).sort({ createdAt: -1 });
    res.json(quizzes);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/api/quizzes/:id", async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id);
    if (!quiz) return res.status(404).json({ message: "Quiz not found" });
    res.json(quiz);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/quizzes", async (req, res) => {
  try {
    let ownerId = req.body.ownerId;
    const authHeader = req.headers["authorization"];
    const token = authHeader && authHeader.split(" ")[1];
    if (token) {
      try {
        const decoded = jwt.verify(token, JWT_SECRET);
        ownerId = decoded.userId;
      } catch (e) {
        // ignore invalid token for public posts
      }
    }
    const quizData = { ...req.body };
    if (ownerId) {
      quizData.ownerId = ownerId;
    }
    const quiz = await Quiz.create(quizData);
    res.json(quiz);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete("/api/quizzes/:id", authenticateToken, async (req, res) => {
  try {
    const quiz = await Quiz.findOneAndDelete({ _id: req.params.id, ownerId: req.user.userId });
    if (!quiz) return res.status(404).json({ message: "Quiz not found or not owned by user" });
    res.json({ message: "Quiz deleted successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Room PIN Routes
app.get("/api/rooms/mine", authenticateToken, async (req, res) => {
  try {
    const rooms = await GameRoom.find({ hostId: req.user.userId })
      .populate("quizId")
      .sort({ createdAt: -1 });
    res.json(rooms);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/rooms", authenticateToken, async (req, res) => {
  try {
    const { quizId, pin, maxPlayers } = req.body;
    let finalPin = pin;
    if (finalPin) {
      const clash = await GameRoom.findOne({ pin: finalPin, isActive: true });
      if (clash) return res.status(400).json({ message: "PIN already in use" });
    } else {
      for (let i = 0; i < 12; i++) {
        const candidate = String(Math.floor(100000 + Math.random() * 900000));
        const clash = await GameRoom.findOne({ pin: candidate, isActive: true });
        if (!clash) {
          finalPin = candidate;
          break;
        }
      }
    }

    if (!finalPin) return res.status(400).json({ message: "Could not generate a unique PIN" });

    const room = await GameRoom.create({
      pin: finalPin,
      quizId,
      hostId: req.user.userId,
      maxPlayers: maxPlayers || 10,
      isActive: true,
      players: [],
    });

    res.json(room);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/api/rooms/:pin", async (req, res) => {
  try {
    const room = await GameRoom.findOne({ pin: req.params.pin, isActive: true }).populate("quizId");
    if (!room) return res.status(404).json({ message: "Active game room not found" });
    res.json(room);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/rooms/join", async (req, res) => {
  try {
    const { pin, name } = req.body;
    const room = await GameRoom.findOne({ pin, isActive: true });
    if (!room) return res.status(404).json({ message: "Game room not found or inactive" });

    const nameLower = name.trim().toLowerCase();
    const isApproved = room.players.some((p) => p.name.toLowerCase() === nameLower);
    const isPending = room.pendingPlayers.some((p) => p.name.toLowerCase() === nameLower);

    if (isApproved) {
      return res.json({ status: "approved", room });
    }
    if (isPending) {
      return res.json({ status: "pending", room });
    }

    room.pendingPlayers.push({ name: name.trim(), score: 0, correctCount: 0, incorrectCount: 0 });
    await room.save();
    res.json({ status: "pending", room });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/api/rooms/:pin/status", async (req, res) => {
  try {
    const { pin } = req.params;
    const { name } = req.query;
    if (!name) return res.status(400).json({ message: "Player name is required" });

    const room = await GameRoom.findOne({ pin, isActive: true });
    if (!room) return res.json({ status: "inactive" });

    const nameLower = name.toString().toLowerCase();
    const isApproved = room.players.some((p) => p.name.toLowerCase() === nameLower);
    if (isApproved) {
      return res.json({ status: "approved" });
    }

    const isPending = room.pendingPlayers.some((p) => p.name.toLowerCase() === nameLower);
    if (isPending) {
      return res.json({ status: "pending" });
    }

    return res.json({ status: "rejected" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/rooms/:pin/approve", authenticateToken, async (req, res) => {
  try {
    const { pin } = req.params;
    const { name } = req.body;
    const room = await GameRoom.findOne({ pin, hostId: req.user.userId, isActive: true });
    if (!room) return res.status(404).json({ message: "Active room not found" });

    const playerIndex = room.pendingPlayers.findIndex(
      (p) => p.name.toLowerCase() === name.toLowerCase()
    );
    if (playerIndex === -1) {
      // Maybe already approved
      const exists = room.players.some((p) => p.name.toLowerCase() === name.toLowerCase());
      if (exists) {
        return res.json({ message: "Player already approved", room });
      }
      return res.status(404).json({ message: "Player not found in pending requests" });
    }

    const player = room.pendingPlayers[playerIndex];
    room.pendingPlayers.splice(playerIndex, 1);
    room.players.push(player);
    await room.save();

    res.json({ message: "Player approved", room });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/rooms/:pin/reject", authenticateToken, async (req, res) => {
  try {
    const { pin } = req.params;
    const { name } = req.body;
    const room = await GameRoom.findOne({ pin, hostId: req.user.userId, isActive: true });
    if (!room) return res.status(404).json({ message: "Active room not found" });

    room.pendingPlayers = room.pendingPlayers.filter(
      (p) => p.name.toLowerCase() !== name.toLowerCase()
    );
    room.players = room.players.filter(
      (p) => p.name.toLowerCase() !== name.toLowerCase()
    );
    await room.save();

    res.json({ message: "Player rejected", room });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/rooms/:pin/deactivate", authenticateToken, async (req, res) => {
  try {
    const { pin } = req.params;
    const room = await GameRoom.findOneAndUpdate(
      { pin, hostId: req.user.userId },
      { isActive: false },
      { new: true }
    );
    if (!room) return res.status(404).json({ message: "Room not found or not owned by you" });
    res.json({ message: "Room deactivated successfully", room });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/rooms/:pin/submit", async (req, res) => {
  try {
    const { name, score, correctCount, incorrectCount } = req.body;
    const room = await GameRoom.findOne({ pin: req.params.pin, isActive: true });
    if (!room) return res.status(404).json({ message: "Active game room not found" });

    room.players.push({
      name,
      score: score || 0,
      correctCount: correctCount || 0,
      incorrectCount: incorrectCount || 0,
    });
    await room.save();
    res.json({ message: "Score submitted successfully", room });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/rooms/:pin/kick", authenticateToken, async (req, res) => {
  try {
    const { pin } = req.params;
    const { name } = req.body;
    const room = await GameRoom.findOne({ pin, hostId: req.user.userId, isActive: true });
    if (!room) return res.status(404).json({ message: "Active room not found" });

    room.players = room.players.filter(
      (p) => p.name.toLowerCase() !== name.toLowerCase()
    );
    await room.save();

    res.json({ message: "Player kicked successfully", room });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/rooms/:pin/reactivate", authenticateToken, async (req, res) => {
  try {
    const { pin } = req.params;

    // Check if PIN is currently taken by another active room
    const clash = await GameRoom.findOne({ pin, isActive: true });
    if (clash) {
      return res.status(400).json({
        message: "This room number is currently taken by another player. Please create a new one or Generate a new 6 Digit pin."
      });
    }

    // Reactivate this inactive room
    const room = await GameRoom.findOne({ pin, hostId: req.user.userId, isActive: false });
    if (!room) return res.status(404).json({ message: "Inactive room not found or not owned by you" });

    room.isActive = true;
    room.players = [];
    room.pendingPlayers = [];
    await room.save();

    res.json({ message: "Room reactivated successfully", room });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete("/api/rooms/:pin", authenticateToken, async (req, res) => {
  try {
    const { pin } = req.params;
    const room = await GameRoom.findOneAndDelete({ pin, hostId: req.user.userId });
    if (!room) return res.status(404).json({ message: "Room not found or not owned by you" });
    res.json({ message: "Room deleted successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Stats Routes
app.get("/api/users/stats", authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const quizzes = await Quiz.find({ ownerId: userId });
    const rooms = await GameRoom.find({ hostId: userId });

    const quizCount = quizzes.length;
    const questionCount = quizzes.reduce((sum, q) => sum + (q.questions ? q.questions.length : 0), 0);

    const players = rooms.flatMap((r) => r.players || []);
    const playerCount = players.length;
    const correct = players.reduce((sum, p) => sum + (p.correctCount || 0), 0);
    const incorrect = players.reduce((sum, p) => sum + (p.incorrectCount || 0), 0);

    const ranking = [...players]
      .sort((a, b) => b.score - a.score)
      .slice(0, 8);

    res.json({
      quizCount,
      questionCount,
      playerCount,
      correct,
      incorrect,
      ranking,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── Admin Routes ────────────────────────────────────────────────────────────

// Admin Authentication Middleware
function authenticateAdmin(req, res, next) {
  authenticateToken(req, res, () => {
    if (req.user.role !== "admin") {
      return res.status(403).json({ message: "Admin access required" });
    }
    next();
  });
}

// Track Visit Endpoint
app.post("/api/visits", async (req, res) => {
  try {
    const visit = await SiteVisit.create({});
    res.json({ success: true, visit });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Admin Data Endpoint
app.get("/api/admin/data", authenticateAdmin, async (req, res) => {
  try {
    const [profiles, quizzes, rooms, visits] = await Promise.all([
      User.find({}).sort({ createdAt: 1 }),
      Quiz.find({}).sort({ createdAt: -1 }),
      GameRoom.find({}),
      SiteVisit.find({}),
    ]);

    // Let's format profiles to look like Supabase profiles
    const formattedProfiles = profiles.map(u => ({
      id: u._id.toString(),
      first_name: u.firstName,
      last_name: u.lastName,
      email: u.email,
      created_at: u.createdAt,
      role: u.role,
    }));

    // Let's format quizzes to look like Supabase quizzes for compatibility
    const formattedQuizzes = quizzes.map(q => ({
      id: q._id.toString(),
      title: q.title,
      topic: q.topic,
      owner_id: q.ownerId ? q.ownerId.toString() : null,
      is_public: q.isPublic,
      isDefault: q.isDefault || false,
      created_at: q.createdAt,
      questions: [{ count: q.questions ? q.questions.length : 0 }],
      questionsList: q.questions || [], // keep questions list for edit modal
      description: q.description || "",
      timerSeconds: q.timerSeconds || 15,
    }));

    // Let's format rooms to look like Supabase rooms for compatibility
    const formattedRooms = rooms.map(r => ({
      id: r._id.toString(),
      host_id: r.hostId ? r.hostId.toString() : null,
      created_at: r.createdAt,
      game_players: [{ count: r.players ? r.players.length : 0 }],
    }));

    // Seed mock visits if none exist, to make the graph display nicely
    let finalVisits = visits;
    if (visits.length === 0) {
      const mockVisits = [];
      const now = new Date();
      // Generate some visits over the last 30 days
      for (let i = 0; i < 60; i++) {
        const daysAgo = Math.floor(Math.random() * 30);
        const date = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000);
        mockVisits.push({ createdAt: date });
      }
      await SiteVisit.insertMany(mockVisits);
      finalVisits = await SiteVisit.find({});
    }

    res.json({
      profiles: formattedProfiles,
      quizzes: formattedQuizzes,
      rooms: formattedRooms,
      visits: finalVisits,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Toggle Default Status on a Quiz
app.post("/api/admin/quizzes/:id/default", authenticateAdmin, async (req, res) => {
  try {
    const { isDefault } = req.body;
    const quiz = await Quiz.findByIdAndUpdate(req.params.id, { isDefault }, { new: true });
    if (!quiz) return res.status(404).json({ message: "Quiz not found" });
    res.json({ message: "Quiz default status updated", quiz });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Edit Quiz
app.put("/api/admin/quizzes/:id", authenticateAdmin, async (req, res) => {
  try {
    const { title, description, timerSeconds, isPublic, isDefault, topic, questions } = req.body;
    const quiz = await Quiz.findByIdAndUpdate(
      req.params.id,
      { title, description, timerSeconds, isPublic, isDefault, topic, questions },
      { new: true }
    );
    if (!quiz) return res.status(404).json({ message: "Quiz not found" });
    res.json({ message: "Quiz updated successfully", quiz });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete Quiz
app.delete("/api/admin/quizzes/:id", authenticateAdmin, async (req, res) => {
  try {
    const quiz = await Quiz.findByIdAndDelete(req.params.id);
    if (!quiz) return res.status(404).json({ message: "Quiz not found" });
    res.json({ message: "Quiz deleted successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update User Role by Email
app.post("/api/admin/users/role", authenticateAdmin, async (req, res) => {
  try {
    const { email, role } = req.body;
    if (!["admin", "user"].includes(role)) {
      return res.status(400).json({ message: "Invalid role. Must be 'admin' or 'user'." });
    }
    const user = await User.findOneAndUpdate({ email: email.trim().toLowerCase() }, { role }, { new: true });
    if (!user) return res.status(404).json({ message: "User with this email not found" });
    res.json({ message: `User role updated to ${role}`, user: { email: user.email, role: user.role } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Master Delete (Factory Reset)
app.post("/api/admin/master-delete", authenticateAdmin, async (req, res) => {
  try {
    const { target } = req.body; // "all" | "quizzes" | "users"
    const currentAdminId = req.user.userId;

    if (target === "all") {
      // Delete all quizzes
      await Quiz.deleteMany({});
      // Delete all rooms
      await GameRoom.deleteMany({});
      // Delete all visits
      await SiteVisit.deleteMany({});
      // Delete all users except current admin
      await User.deleteMany({ _id: { $ne: currentAdminId } });
      res.json({ message: "Factory reset complete. All data wiped except current admin." });
    } else if (target === "quizzes") {
      // Delete all quizzes
      await Quiz.deleteMany({});
      // Delete all rooms (since they reference quizzes)
      await GameRoom.deleteMany({});
      res.json({ message: "All quizzes and active rooms wiped." });
    } else if (target === "users") {
      // Delete all users except current admin
      await User.deleteMany({ _id: { $ne: currentAdminId } });
      // Delete all rooms (since they reference hosts)
      await GameRoom.deleteMany({});
      res.json({ message: "All users wiped except current admin." });
    } else {
      res.status(400).json({ message: "Invalid master-delete target." });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => console.log(`QuizMaker Backend server running on port ${PORT}`));
