const mongoose = require("mongoose");


// =====================================
// DATE VALIDATION HELPER
// =====================================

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


// =====================================
// TASK SCHEMA
// =====================================

const taskSchema = new mongoose.Schema(

    {

        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },


        title: {
            type: String,
            required: true,
            trim: true,
            maxlength: 100
        },


        description: {
            type: String,
            default: "",
            trim: true,
            maxlength: 1000
        },


        category: {
            type: String,
            required: true,
            trim: true,
            maxlength: 50
        },


        startDate: {
            type: String,
            required: true,
            validate: {
                validator: isValidDate,
                message: "Invalid start date."
            }
        },


        deadline: {
            type: String,
            required: true,
            validate: {
                validator: isValidDate,
                message: "Invalid deadline."
            }
        },


        estimatedDays: {
            type: Number,
            required: true,
            min: 1
        },


        dailyHours: {
            type: Number,
            default: 1,
            min: 0.1,
            max: 24
        },


        dailyTarget: {
            type: String,
            default: "",
            trim: true,
            maxlength: 200
        },


        priority: {
            type: String,
            enum: ["Low", "Medium", "High"],
            default: "Medium"
        },


        status: {
            type: String,
            enum: ["Pending", "In Progress", "Completed"],
            default: "Pending"
        },


        completedAt: {
            type: Date,
            default: null
        },


        // SMART DEADLINE MANAGEMENT

        totalWork: {
            type: Number,
            required: true,
            min: 1
        },


        completedWork: {
            type: Number,
            default: 0,
            min: 0,

            validate: {
                validator: function (value) {
                    return value <= this.totalWork;
                },

                message: "Completed work cannot exceed total work."
            }
        },


        unitName: {
            type: String,
            default: "Tasks",
            trim: true,
            maxlength: 50
        },


        revisedDeadline: {
            type: String,
            default: null,
            validate: {
                validator: function (value) {
                    return value === null || isValidDate(value);
                },

                message: "Invalid revised deadline."
            }
        },


        remainingDays: {
            type: Number,
            default: null,
            min: 0
        }

    },

    {
        timestamps: true
    }

);


// =====================================
// TASK VALIDATION
// =====================================

taskSchema.pre("validate", function () {

    // Validate start date and deadline

    if (
        isValidDate(this.startDate) &&
        isValidDate(this.deadline) &&
        this.startDate > this.deadline
    ) {

        this.invalidate(
            "deadline",
            "Deadline cannot be before start date."
        );

    }


    // Validate completed work

    if (
        this.completedWork !== undefined &&
        this.totalWork !== undefined &&
        this.completedWork > this.totalWork
    ) {

        this.invalidate(
            "completedWork",
            "Completed work cannot exceed total work."
        );

    }


    // Validate completed task status

    if (this.status === "Completed") {

        if (this.totalWork !== undefined) {
            this.completedWork = this.totalWork;
        }

        if (!this.completedAt) {
            this.completedAt = new Date();
        }

    } else {

        this.completedAt = null;

    }

});


// =====================================
// DATABASE INDEXES
// =====================================

taskSchema.index({
    user: 1,
    status: 1
});

taskSchema.index({
    user: 1,
    deadline: 1
});


// =====================================
// EXPORT
// =====================================

module.exports = mongoose.model("Task", taskSchema);