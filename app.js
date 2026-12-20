require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const path = require("path");

const authMiddleware = require("./middleware/authMiddleware");

const authRoutes = require("./routes/auth");
const taskRoutes = require("./routes/tasks");
const notificationRoutes = require("./routes/notifications");

const app = express();

// MongoDB connection cache
let connectionPromise = null;

async function connectDB() {

    if (mongoose.connection.readyState === 1) {
        return;
    }

    if (!process.env.MONGO_URI) {
        throw new Error("MONGO_URI environment variable is missing");
    }

    if (!connectionPromise) {

        connectionPromise = mongoose.connect(process.env.MONGO_URI)
            .catch((error) => {

                connectionPromise = null;

                throw error;

            });

    }

    await connectionPromise;
}

// Basic middleware
app.use(express.json());

app.use(express.urlencoded({ extended: true }));

// Connect database before API requests
app.use("/api", async (req, res, next) => {

    try {

        await connectDB();

        next();

    } catch (error) {

        console.error("MongoDB connection error:", error.message);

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

// Static frontend files
app.use(express.static(path.join(__dirname, "public")));

// Home route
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

module.exports = app;