const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(

    {
        name: {

            type: String,

            required: [true, "Name is required"],

            trim: true,

            minlength: [2, "Name must contain at least 2 characters"],

            maxlength: [50, "Name cannot exceed 50 characters"]

        },


        email: {

            type: String,

            required: [true, "Email is required"],

            unique: true,

            lowercase: true,

            trim: true,

            maxlength: 100,

            match: [
                /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                "Please enter a valid email address"
            ]

        },


        password: {

            type: String,

            required: [true, "Password is required"],

            minlength: [6, "Password must contain at least 6 characters"],

            select: false

        }

    },

    {

        timestamps: true

    }

);


// Email index

userSchema.index({

    email: 1

}, {

    unique: true

});


module.exports = mongoose.model("User", userSchema);