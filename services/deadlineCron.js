// ===============================
// IMPORTS
// ===============================

const cron = require("node-cron");

const Task = require("../models/Task");

const calculateDeadline = require("./smartScheduler");

const generateNotifications = require("./notificationService");


// ===============================
// CRON STATE
// ===============================

let cronStarted = false;

let cronRunning = false;


// ===============================
// DEADLINE RECALCULATION
// ===============================

async function recalculateDeadlines() {

    // Prevent overlapping executions

    if (cronRunning) {

        console.log("Previous deadline calculation is still running.");

        return;

    }

    cronRunning = true;

    console.log("----------------------------------");
    console.log("Running automatic deadline recalculation...");
    console.log("----------------------------------");

    try {

        // Find active tasks

        const tasks = await Task.find({

            status: {
                $in: ["Pending", "In Progress"]
            }

        });

        let updatedCount = 0;

        let failedCount = 0;


        // Recalculate deadlines

        for (const task of tasks) {

            try {

                const result = calculateDeadline(task);

                task.remainingDays = result.remainingDays;

                task.revisedDeadline = result.revisedDeadline;

                await task.save();

                updatedCount++;

            } catch (error) {

                failedCount++;

                console.error(
                    `Failed to update task ${task._id}:`,
                    error.message
                );

            }

        }


        // Report

        console.log("----------------------------------");
        console.log("Deadline Recalculation Completed");
        console.log(`Total Tasks: ${tasks.length}`);
        console.log(`Updated Tasks: ${updatedCount}`);
        console.log(`Failed Tasks: ${failedCount}`);
        console.log("----------------------------------");


        // Generate notifications

        try {

            const notificationResult = await generateNotifications();

            console.log("Notification generation completed.");

            console.log(
                `New Notifications: ${notificationResult.createdCount}`
            );

        } catch (error) {

            console.error(
                "Notification generation failed:",
                error.message
            );

        }

    } catch (error) {

        console.error(
            "Deadline Cron Failed:",
            error.message
        );

    } finally {

        cronRunning = false;

    }

}


// ===============================
// START DEADLINE CRON
// ===============================

function startDeadlineCron() {

    if (cronStarted) {

        console.log("Deadline Cron is already running.");

        return;

    }

    try {

        // Schedule daily execution at 12:05 AM

        cron.schedule(

            "5 0 * * *",

            async () => {

                await recalculateDeadlines();

            },

            {
                timezone: "Asia/Kolkata"
            }

        );


        cronStarted = true;


        console.log("----------------------------------");
        console.log("Automatic Deadline Scheduler Started.");
        console.log("Schedule: Every day at 12:05 AM");
        console.log("Timezone: Asia/Kolkata");
        console.log("----------------------------------");


        // Run once when server starts

        recalculateDeadlines();

    } catch (error) {

        console.error(
            "Unable to start Deadline Cron:",
            error.message
        );

    }

}


// ===============================
// EXPORT
// ===============================

module.exports = startDeadlineCron;