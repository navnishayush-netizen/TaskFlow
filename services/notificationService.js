// ===============================
// IMPORTS
// ===============================

const Task = require("../models/Task");
const Notification = require("../models/Notification");


// ===============================
// DATE HELPERS
// ===============================

// Get today's date in India

function getTodayDate() {

    const parts = new Intl.DateTimeFormat("en-CA", {

        timeZone: "Asia/Kolkata",

        year: "numeric",

        month: "2-digit",

        day: "2-digit"

    }).formatToParts(new Date());


    const year = parts.find(p => p.type === "year").value;

    const month = parts.find(p => p.type === "month").value;

    const day = parts.find(p => p.type === "day").value;


    return `${year}-${month}-${day}`;

}


// Convert date string into UTC timestamp

function getUTCDate(dateString) {

    return new Date(`${dateString}T00:00:00.000Z`);

}


// Get India day's UTC boundaries

function getIndiaDayBounds(today) {

    const [year, month, day] = today.split("-").map(Number);


    // India is UTC +05:30

    const todayStart = new Date(Date.UTC(

        year,

        month - 1,

        day

    ) - (5.5 * 60 * 60 * 1000));


    const tomorrowStart = new Date(

        todayStart.getTime() + (24 * 60 * 60 * 1000)

    );


    return {

        todayStart,

        tomorrowStart

    };

}


// ===============================
// NOTIFICATION SERVICE
// ===============================

async function generateNotifications() {

    console.log("Generating task notifications...");


    try {

        const today = getTodayDate();

        const todayDate = getUTCDate(today);


        const {

            todayStart,

            tomorrowStart

        } = getIndiaDayBounds(today);


        // Fetch incomplete tasks

        const tasks = await Task.find({

            status: { $ne: "Completed" },

            user: { $exists: true, $ne: null }

        });


        let createdCount = 0;

        let skippedCount = 0;

        let failedCount = 0;


        // Process every task

        for (const task of tasks) {

            try {

                // Get effective deadline

                const deadline = task.revisedDeadline || task.deadline;


                if (!deadline || !/^\d{4}-\d{2}-\d{2}$/.test(deadline)) {

                    skippedCount++;

                    continue;

                }


                const deadlineDate = getUTCDate(deadline);


                // Validate date

                if (Number.isNaN(deadlineDate.getTime())) {

                    skippedCount++;

                    continue;

                }


                // Calculate remaining days

                const daysLeft = Math.round(

                    (deadlineDate.getTime() - todayDate.getTime()) /

                    (1000 * 60 * 60 * 24)

                );


                let type = null;

                let message = "";


                // Overdue task

                if (daysLeft < 0) {

                    type = "Overdue";

                    message = `Your task "${task.title}" is overdue by ${Math.abs(daysLeft)} day(s).`;

                }


                // Upcoming task

                else if (daysLeft <= 2) {

                    type = "Upcoming";


                    if (daysLeft === 0) {

                        message = `Your task "${task.title}" is due today.`;

                    } else {

                        message = `Your task "${task.title}" is due in ${daysLeft} day(s).`;

                    }

                }


                // No notification required

                if (!type) {

                    skippedCount++;

                    continue;

                }


                // Check duplicate notification for today

                const existing = await Notification.findOne({

                    user: task.user,

                    taskId: task._id,

                    type: type,

                    createdAt: {

                        $gte: todayStart,

                        $lt: tomorrowStart

                    }

                });


                // Create notification if it doesn't exist

                if (!existing) {

                    await Notification.create({

                        user: task.user,

                        taskId: task._id,

                        title: type === "Overdue"

                            ? "Overdue Task"

                            : "Upcoming Deadline",

                        message: message,

                        type: type,

                        isRead: false

                    });


                    createdCount++;

                } else {

                    skippedCount++;

                }


            } catch (error) {

                failedCount++;

                console.error(

                    `Notification failed for task ${task._id}:`,

                    error.message

                );

            }

        }


        // Final report

        console.log("----------------------------------");

        console.log("Notification Generation Completed");

        console.log(`Date: ${today}`);

        console.log(`Total Tasks: ${tasks.length}`);

        console.log(`Created: ${createdCount}`);

        console.log(`Skipped: ${skippedCount}`);

        console.log(`Failed: ${failedCount}`);

        console.log("----------------------------------");


        return {

            totalTasks: tasks.length,

            createdCount,

            skippedCount,

            failedCount

        };


    } catch (error) {

        console.error("Notification Service Error:", error);

        throw error;

    }

}


// ===============================
// EXPORT
// ===============================

module.exports = generateNotifications;