
require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");

const authMiddleware = require("./middleware/authMiddleware");

const authRoutes = require("./routes/auth");
const taskRoutes = require("./routes/tasks");
const notificationRoutes = require("./routes/notifications");

const app = express();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// MongoDB connection cache
let dbConnection = null;

async function connectDB() {
    if (mongoose.connection.readyState === 1) {
        return;
    }

    if (!process.env.MONGO_URL) {
        throw new Error("MONGO_URL is not configured");
    }

    if (!dbConnection) {
        dbConnection = mongoose.connect(process.env.MONGO_URL)
            .catch((error) => {
                dbConnection = null;
                throw error;
            });
    }

    await dbConnection;
}

// Database middleware for API routes
app.use("/api", async (req, res, next) => {
    try {
        await connectDB();
        next();
    } catch (error) {
        console.error("Database Error:", error);

        res.status(500).json({
            success: false,
            message: "Database connection failed"
        });
    }
});

// Authentication routes
app.use("/api/auth", authRoutes);

// Protected routes
app.use("/api/tasks", authMiddleware, taskRoutes);

app.use("/api/notifications", authMiddleware, notificationRoutes);

// Home page
app.get("/", (req, res) => {
    res.redirect("/login.html");
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "Route not found"
    });
});

// Export Express app for Vercel
module.exports = app;
