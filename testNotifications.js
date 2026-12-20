require("dotenv").config();

const mongoose = require("mongoose");
const generateNotifications = require("./services/notificationService");

async function testNotifications() {
    try {
        await mongoose.connect(process.env.MONGO_URL);
        console.log("MongoDB Connected");

        await generateNotifications();

        console.log("Notification test completed!");
    } catch (error) {
        console.error("Test failed:", error);
    } finally {
        await mongoose.disconnect();
    }
}

testNotifications();