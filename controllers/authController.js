const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");


// =====================================
// REGISTER USER
// =====================================

exports.register = async (req, res) => {

    try {

        const { name, email, password } = req.body;

        // Validate required fields

        if (!name || !email || !password) {

            return res.status(400).json({
                message: "All fields are required."
            });

        }

        // Validate data types

        if (
            typeof name !== "string" ||
            typeof email !== "string" ||
            typeof password !== "string"
        ) {

            return res.status(400).json({
                message: "Invalid input data."
            });

        }

        const cleanName = name.trim();
        const cleanEmail = email.trim().toLowerCase();

        // Validate name

        if (cleanName.length < 2 || cleanName.length > 50) {

            return res.status(400).json({
                message: "Name must be between 2 and 50 characters."
            });

        }

        // Validate email

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailRegex.test(cleanEmail)) {

            return res.status(400).json({
                message: "Please enter a valid email address."
            });

        }

        // Validate password

        if (password.length < 6 || password.length > 72) {

            return res.status(400).json({
                message: "Password must contain 6 to 72 characters."
            });

        }

        // Check existing user

        const existingUser = await User.findOne({
            email: cleanEmail
        });

        if (existingUser) {

            return res.status(409).json({
                message: "Email already registered."
            });

        }

        // Hash password

        const hashedPassword = await bcrypt.hash(password, 10);

        // Create user

        const user = await User.create({

            name: cleanName,
            email: cleanEmail,
            password: hashedPassword

        });

        return res.status(201).json({

            message: "Registration successful.",

            user: {
                id: user._id,
                name: user.name,
                email: user.email
            }

        });

    } catch (error) {

        console.error("Registration Error:", error);

        if (error.code === 11000) {

            return res.status(409).json({
                message: "Email already registered."
            });

        }

        return res.status(500).json({
            message: "Registration failed. Please try again."
        });

    }

};



// =====================================
// LOGIN USER
// =====================================

exports.login = async (req, res) => {

    try {

        const { email, password } = req.body;

        // Validate required fields

        if (!email || !password) {

            return res.status(400).json({
                message: "Email and password are required."
            });

        }

        // Validate data types

        if (
            typeof email !== "string" ||
            typeof password !== "string"
        ) {

            return res.status(400).json({
                message: "Invalid input data."
            });

        }

        const cleanEmail = email.trim().toLowerCase();

        // Validate email

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailRegex.test(cleanEmail)) {

            return res.status(400).json({
                message: "Please enter a valid email address."
            });

        }

        // Check JWT secret

        if (!process.env.JWT_SECRET) {

            console.error("JWT_SECRET is missing.");

            return res.status(500).json({
                message: "Server authentication configuration error."
            });

        }

        // Find user and explicitly include password

        const user = await User.findOne({
            email: cleanEmail
        }).select("+password");

        if (!user) {

            return res.status(401).json({
                message: "Invalid email or password."
            });

        }

        // Compare password

        const isMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!isMatch) {

            return res.status(401).json({
                message: "Invalid email or password."
            });

        }

        // Generate JWT token

        const token = jwt.sign(

            {
                id: user._id.toString()
            },

            process.env.JWT_SECRET,

            {
                expiresIn: "7d"
            }

        );

        // Send response

        return res.status(200).json({

            message: "Login successful.",

            token,

            user: {
                id: user._id,
                name: user.name,
                email: user.email
            }

        });

    } catch (error) {

        console.error("Login Error:", error);

        return res.status(500).json({
            message: "Login failed. Please try again."
        });

    }

};