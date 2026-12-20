// ===============================
// IMPORTS
// ===============================

const express = require("express");
const mongoose = require("mongoose");

const router = express.Router();

const Task = require("../models/Task");
const Notification = require("../models/Notification");

const calculateDeadline = require("../services/smartScheduler");


// ===============================
// HELPER FUNCTIONS
// ===============================

// Validate MongoDB ID

function isValidTaskId(id) {
    return mongoose.isValidObjectId(id);
}


// Validate date format and actual calendar date

function isValidDate(dateString) {

    if (typeof dateString !== "string") {
        return false;
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
        return false;
    }

    const date = new Date(`${dateString}T00:00:00.000Z`);

    return (
        !isNaN(date.getTime()) &&
        date.toISOString().slice(0, 10) === dateString
    );

}


// Validate positive number

function isPositiveNumber(value) {

    return (
        value !== null &&
        value !== "" &&
        Number.isFinite(Number(value)) &&
        Number(value) > 0
    );

}


// ===============================
// GET ALL TASKS
// ===============================

router.get("/", async (req, res) => {

    try {

        const tasks = await Task.find({

            user: req.user.id

        }).sort({

            createdAt: -1

        });

        return res.status(200).json(tasks);

    } catch (err) {

        console.error("Fetch Tasks Error:", err);

        return res.status(500).json({

            message: "Unable to fetch tasks."

        });

    }

});


// ===============================
// ADD NEW TASK
// ===============================

router.post("/", async (req, res) => {

    try {

        const {

            title,
            description,
            category,
            startDate,
            deadline,
            estimatedDays,
            dailyHours,
            dailyTarget,
            priority,
            totalWork,
            unitName

        } = req.body;


        // Validate required fields

        if (
            !title ||
            !category ||
            !startDate ||
            !deadline ||
            estimatedDays === undefined ||
            totalWork === undefined
        ) {

            return res.status(400).json({

                message: "Please fill all required fields."

            });

        }


        // Validate string fields

        if (
            typeof title !== "string" ||
            typeof category !== "string"
        ) {

            return res.status(400).json({

                message: "Invalid title or category."

            });

        }


        if (!title.trim() || !category.trim()) {

            return res.status(400).json({

                message: "Title and category cannot be empty."

            });

        }


        // Validate numeric fields

        if (
            !isPositiveNumber(estimatedDays) ||
            !isPositiveNumber(totalWork)
        ) {

            return res.status(400).json({

                message: "Estimated days and total work must be positive numbers."

            });

        }


        if (
            !Number.isInteger(Number(totalWork))
        ) {

            return res.status(400).json({

                message: "Total work must be a whole number."

            });

        }


        // Validate daily hours

        const workingHours = dailyHours === undefined
            ? 1
            : Number(dailyHours);


        if (
            !Number.isFinite(workingHours) ||
            workingHours < 0.1 ||
            workingHours > 24
        ) {

            return res.status(400).json({

                message: "Daily working hours must be between 0.1 and 24."

            });

        }


        // Validate dates

        if (
            !isValidDate(startDate) ||
            !isValidDate(deadline) ||
            startDate > deadline
        ) {

            return res.status(400).json({

                message: "Invalid start date or deadline."

            });

        }


        // Create task

        const task = new Task({

            user: req.user.id,

            title: title.trim(),

            description,

            category: category.trim(),

            startDate,

            deadline,

            estimatedDays: Number(estimatedDays),

            dailyHours: workingHours,

            dailyTarget,

            priority,

            totalWork: Number(totalWork),

            completedWork: 0,

            unitName

        });


        // Calculate initial smart deadline

        const result = calculateDeadline(task);

        task.remainingDays = result.remainingDays;

        task.revisedDeadline = result.revisedDeadline;


        // Save task

        await task.save();


        return res.status(201).json({

            message: "Task created successfully.",

            task

        });

    } catch (err) {

        console.error("Create Task Error:", err);

        if (err.name === "ValidationError") {

            return res.status(400).json({

                message: err.message

            });

        }

        return res.status(500).json({

            message: "Unable to create task."

        });

    }

});


// ===============================
// UPDATE TASK
// ===============================

router.patch("/:id", async (req, res) => {

    try {

        const { id } = req.params;


        // Validate ID

        if (!isValidTaskId(id)) {

            return res.status(400).json({

                message: "Invalid task ID."

            });

        }


        // Find task belonging to logged-in user

        const task = await Task.findOne({

            _id: id,

            user: req.user.id

        });


        if (!task) {

            return res.status(404).json({

                message: "Task not found."

            });

        }


        // Allowed fields

        const allowedFields = [

            "title",
            "description",
            "category",
            "startDate",
            "deadline",
            "estimatedDays",
            "dailyHours",
            "dailyTarget",
            "priority",
            "totalWork",
            "unitName",
            "status"

        ];


        // Reject unexpected fields

        const receivedFields = Object.keys(req.body);

        const invalidFields = receivedFields.filter(

            field => !allowedFields.includes(field)

        );


        if (invalidFields.length > 0) {

            return res.status(400).json({

                message: "Invalid fields provided."

            });

        }


        // Update allowed fields

        for (const field of allowedFields) {

            if (req.body[field] !== undefined) {

                task[field] = req.body[field];

            }

        }


        // Validate numeric fields

        if (
            !isPositiveNumber(task.estimatedDays) ||
            !isPositiveNumber(task.totalWork)
        ) {

            return res.status(400).json({

                message: "Estimated days and total work must be positive numbers."

            });

        }


        if (!Number.isInteger(Number(task.totalWork))) {

            return res.status(400).json({

                message: "Total work must be a whole number."

            });

        }


        if (
            task.completedWork > Number(task.totalWork)
        ) {

            return res.status(400).json({

                message: "Total work cannot be less than already completed work."

            });

        }


        // Validate daily hours

        const workingHours = Number(task.dailyHours);

        if (
            !Number.isFinite(workingHours) ||
            workingHours < 0.1 ||
            workingHours > 24
        ) {

            return res.status(400).json({

                message: "Daily working hours must be between 0.1 and 24."

            });

        }


        task.estimatedDays = Number(task.estimatedDays);

        task.totalWork = Number(task.totalWork);

        task.dailyHours = workingHours;


        // Validate dates

        if (
            !isValidDate(task.startDate) ||
            !isValidDate(task.deadline) ||
            task.startDate > task.deadline
        ) {

            return res.status(400).json({

                message: "Invalid start date or deadline."

            });

        }


        // Handle completed status

        if (task.status === "Completed") {

            task.completedWork = task.totalWork;

            task.remainingDays = 0;

            task.revisedDeadline = null;

            task.completedAt = task.completedAt || new Date();

        } else {

            task.completedAt = null;


            // Automatically determine status from progress

            task.status = task.completedWork > 0

                ? "In Progress"

                : "Pending";


            // Recalculate deadline

            const result = calculateDeadline(task);

            task.remainingDays = result.remainingDays;

            task.revisedDeadline = result.revisedDeadline;

        }


        // Save updated task

        await task.save();


        return res.status(200).json({

            message: "Task updated successfully.",

            task

        });

    } catch (err) {

        console.error("Update Task Error:", err);

        if (err.name === "ValidationError") {

            return res.status(400).json({

                message: err.message

            });

        }

        return res.status(500).json({

            message: "Unable to update task."

        });

    }

});


// ===============================
// DELETE TASK
// ===============================

router.delete("/:id", async (req, res) => {

    try {

        const { id } = req.params;


        // Validate ID

        if (!isValidTaskId(id)) {

            return res.status(400).json({

                message: "Invalid task ID."

            });

        }


        // Delete only logged-in user's task

        const task = await Task.findOneAndDelete({

            _id: id,

            user: req.user.id

        });


        if (!task) {

            return res.status(404).json({

                message: "Task not found."

            });

        }


        // Delete associated notifications

        await Notification.deleteMany({

            taskId: task._id,

            user: req.user.id

        });


        return res.status(200).json({

            message: "Task deleted successfully."

        });

    } catch (err) {

        console.error("Delete Task Error:", err);

        return res.status(500).json({

            message: "Unable to delete task."

        });

    }

});


// ===============================
// UPDATE TASK PROGRESS
// ===============================

router.patch("/:id/progress", async (req, res) => {

    try {

        const { id } = req.params;

        const { completedWork } = req.body;


        // Validate ID

        if (!isValidTaskId(id)) {

            return res.status(400).json({

                message: "Invalid task ID."

            });

        }


        // Validate progress value

        if (
            !Number.isInteger(completedWork) ||
            completedWork < 0
        ) {

            return res.status(400).json({

                message: "Completed work must be a non-negative whole number."

            });

        }


        // Find user's task

        const task = await Task.findOne({

            _id: id,

            user: req.user.id

        });


        if (!task) {

            return res.status(404).json({

                message: "Task not found."

            });

        }


        // Check maximum work limit

        if (completedWork > task.totalWork) {

            return res.status(400).json({

                message: "Completed work cannot exceed total work."

            });

        }


        // Update progress

        task.completedWork = completedWork;


        // Check completion

        if (completedWork === task.totalWork) {

            task.status = "Completed";

            task.completedAt = new Date();

            task.remainingDays = 0;

            task.revisedDeadline = null;

        } else {

            task.status = completedWork > 0

                ? "In Progress"

                : "Pending";


            task.completedAt = null;


            // Recalculate smart deadline

            const result = calculateDeadline(task);

            task.remainingDays = result.remainingDays;

            task.revisedDeadline = result.revisedDeadline;

        }


        // Save progress

        await task.save();


        return res.status(200).json({

            message: "Progress updated successfully.",

            task

        });

    } catch (err) {

        console.error("Progress Update Error:", err);

        if (err.name === "ValidationError") {

            return res.status(400).json({

                message: err.message

            });

        }

        return res.status(500).json({

            message: "Unable to update task progress."

        });

    }

});


// ===============================
// EXPORT
// ===============================

module.exports = router;