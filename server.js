// ===============================
// ENVIRONMENT CONFIGURATION
// ===============================

require("dotenv").config();


// ===============================
// IMPORTS
// ===============================

const express = require("express");
const mongoose = require("mongoose");

const authMiddleware = require("./middleware/authMiddleware");

const authRoutes = require("./routes/auth");
const taskRoutes = require("./routes/tasks");
const notificationRoutes = require("./routes/notifications");

const startDeadlineCron = require("./services/deadlineCron");


// ===============================
// EXPRESS APP
// ===============================

const app = express();


// ===============================
// MIDDLEWARE
// ===============================

// Parse JSON requests
app.use(express.json());

// Parse form data
app.use(express.urlencoded({ extended: true }));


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
// FRONTEND STATIC FILES
// ===============================

app.use(express.static("public"));


// ===============================
// HOME ROUTE
// ===============================

app.get("/", (req, res) => {

    res.redirect("/login.html");

});


// ===============================
// 404 ROUTE
// ===============================

app.use((req, res) => {

    res.status(404).json({
        success: false,
        message: "Route not found"
    });

});


// ===============================
// SERVER CONFIGURATION
// ===============================

const PORT = process.env.PORT || 8080;


// ===============================
// DATABASE CONNECTION
// ===============================

mongoose.connect(process.env.MONGO_URL)

    .then(() => {

        console.log("MongoDB Connected Successfully");

        // Start automatic deadline recalculation
        startDeadlineCron();

        console.log("Deadline Cron Started");

        // Start Express server
        app.listen(PORT, () => {

            console.log(`Server running on port ${PORT}`);

        });

    })

    .catch((error) => {

        console.error("MongoDB Connection Failed:", error.message);

        process.exit(1);

    });