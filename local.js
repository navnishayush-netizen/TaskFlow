
require("dotenv").config();

const mongoose = require("mongoose");
const app = require("./server");

const startDeadlineCron = require("./services/deadlineCron");

const PORT = process.env.PORT || 8080;

async function startServer() {
    try {
        await mongoose.connect(process.env.MONGO_URL);

        console.log("MongoDB Connected Successfully");

        startDeadlineCron();

        app.listen(PORT, () => {
            console.log(`TaskFlow running at http://localhost:${PORT}`);
        });

    } catch (error) {
        console.error("Server startup failed:", error.message);
        process.exit(1);
    }
}

startServer();
