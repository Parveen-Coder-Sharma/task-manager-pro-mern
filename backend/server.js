const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
require('dotenv').config();

// Models and Middleware Imports
const User = require('./models/User');
const Task = require('./models/Task');
const auth = require('./middleware/auth');

const app = express();
app.use(cors());
app.use(express.json());

// --- DATABASE CONNECTION ---
mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log("✅ MongoDB Atlas Connected Successfully!"))
    .catch((err) => console.error("❌ MongoDB Connection Error: ", err));

// ==========================================
// AUTHENTICATION ROUTES
// ==========================================

// Register a new user
app.post('/api/register', async (req, res) => {
    try {
        const { name, email, password } = req.body;
        
        // Check if user already exists
        const existingUser = await User.findOne({ email });
        if (existingUser) return res.status(400).json({ message: "User already exists with this email." });

        // Hash the password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // Save new user
        const newUser = new User({ name, email, password: hashedPassword });
        await newUser.save();
        
        res.status(201).json({ message: "User account created successfully." });
    } catch (error) {
        res.status(500).json({ message: "Internal server error during registration." });
    }
});

// Login existing user
app.post('/api/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        
        // Verify user existence
        const user = await User.findOne({ email });
        if (!user) return res.status(400).json({ message: "Invalid email or password." });

        // Verify password
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(400).json({ message: "Invalid email or password." });

        // Generate JWT Token
        const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET);
        res.status(200).json({ token, user: { id: user._id, name: user.name, email: user.email } });
    } catch (error) {
        res.status(500).json({ message: "Internal server error during authentication." });
    }
});

// ==========================================
// USER PROFILE ROUTES (Protected)
// ==========================================

// Fetch logged-in user profile
app.get('/api/user/profile', auth, async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select('-password');
        if (!user) return res.status(404).json({ error: "User profile not found." });
        res.status(200).json(user);
    } catch (error) {
        res.status(500).json({ error: "Failed to retrieve user profile." });
    }
});

// Update user profile name
app.put('/api/user/profile', auth, async (req, res) => {
    try {
        const updatedUser = await User.findByIdAndUpdate(
            req.user.id,
            { name: req.body.name },
            { new: true }
        ).select('-password');
        res.status(200).json(updatedUser);
    } catch (error) {
        res.status(500).json({ error: "Failed to update profile information." });
    }
});

// ==========================================
// TASK MANAGEMENT ROUTES (Protected)
// ==========================================

// Fetch all tasks for logged-in user
app.get('/api/tasks', auth, async (req, res) => {
    try {
        // Sort by newest first
        const tasks = await Task.find({ user: req.user.id }).sort({ createdAt: -1 });
        res.status(200).json(tasks);
    } catch (error) {
        res.status(500).json({ error: "Failed to retrieve task list." });
    }
});

// Create a new task
app.post('/api/tasks', auth, async (req, res) => {
    try {
        const { title, description, dueDate, priority } = req.body;
        const newTask = new Task({
            user: req.user.id,
            title,
            description,
            dueDate,
            priority
        });
        const savedTask = await newTask.save();
        res.status(201).json(savedTask);
    } catch (error) {
        res.status(500).json({ error: "Failed to create new task." });
    }
});

// Update task completion status
app.put('/api/tasks/:id', auth, async (req, res) => {
    try {
        const updatedTask = await Task.findByIdAndUpdate(
            req.params.id,
            { completed: req.body.completed },
            { new: true }
        );
        res.status(200).json(updatedTask);
    } catch (error) {
        res.status(500).json({ error: "Failed to update task status." });
    }
});

// Delete a task
app.delete('/api/tasks/:id', auth, async (req, res) => {
    try {
        await Task.findByIdAndDelete(req.params.id);
        res.status(200).json({ message: "Task deleted successfully." });
    } catch (error) {
        res.status(500).json({ error: "Failed to delete task." });
    }
});

// --- SERVER INITIALIZATION ---
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Server actively running on port ${PORT}`));