const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },

        taskId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Task",
            required: true,
            index: true
        },

        title: {
            type: String,
            required: true,
            trim: true,
            maxlength: 100
        },

        message: {
            type: String,
            required: true,
            trim: true,
            maxlength: 500
        },

        type: {
            type: String,
            enum: ["Upcoming", "Overdue", "Reminder"],
            default: "Reminder",
            required: true
        },

        isRead: {
            type: Boolean,
            default: false
        }
    },

    {
        timestamps: true
    }
);


// Compound indexes for faster notification queries

notificationSchema.index({
    user: 1,
    createdAt: -1
});

notificationSchema.index({
    user: 1,
    isRead: 1
});

notificationSchema.index({
    user: 1,
    taskId: 1,
    type: 1,
    createdAt: -1
});


module.exports = mongoose.model("Notification", notificationSchema);