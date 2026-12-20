
require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const path = require("path");

const authMiddleware = require("./middleware/authMiddleware");

const authRoutes = require("./routes/auth");
const taskRoutes = require("./routes/tasks");
const notificationRoutes = require("./routes/notifications");

const app = express();

// ===============================
// MIDDLEWARE
// ===============================

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ===============================
// DATABASE CONNECTION
// ===============================

let dbConnection = null;

async function connectDB() {
    if (mongoose.connection.readyState === 1) {
        return;
    }

    if (!process.env.MONGO_URL) {
        throw new Error("MONGO_URL environment variable is missing");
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

// ===============================
// API HEALTH CHECK
// ===============================

app.get("/api/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "TaskFlow API is running"
    });
});

// ===============================
// DATABASE MIDDLEWARE
// ===============================

app.use("/api", async (req, res, next) => {
    try {
        await connectDB();
        next();
    } catch (error) {
        console.error("MongoDB Error:", error.message);

        res.status(503).json({
            success: false,
            message: "Database connection failed"
        });
    }
});

// ===============================
// AUTHENTICATION ROUTES
// ===============================

app.use("/api/auth", authRoutes);

// ===============================
// PROTECTED ROUTES
// ===============================

app.use("/api/tasks", authMiddleware, taskRoutes);

app.use("/api/notifications", authMiddleware, notificationRoutes);

// ===============================
// FRONTEND ROUTE
// ===============================

app.get("/", (req, res) => {
    res.redirect("/login.html");
});

// ===============================
// 404 HANDLER
// ===============================

app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "Route not found"
    });
});

// ===============================
// GLOBAL ERROR HANDLER
// ===============================

app.use((error, req, res, next) => {
    console.error("Application Error:", error);

    if (res.headersSent) {
        return next(error);
    }

    res.status(500).json({
        success: false,
        message: "Internal server error"
    });
});

// ===============================
// EXPORT APP FOR VERCEL
// ===============================

module.exports = app;
