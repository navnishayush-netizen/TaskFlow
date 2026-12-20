const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");

function authMiddleware(req, res, next) {

    try {

        // Check JWT Secret

        if (!process.env.JWT_SECRET) {

            console.error("JWT_SECRET is missing in environment variables.");

            return res.status(500).json({

                message: "Server authentication configuration error."

            });

        }


        // Get Authorization Header

        const authHeader = req.headers.authorization;


        if (!authHeader || !authHeader.startsWith("Bearer ")) {

            return res.status(401).json({

                message: "Access denied. Please login."

            });

        }


        // Extract Token

        const token = authHeader.slice(7).trim();


        if (!token) {

            return res.status(401).json({

                message: "Authentication token is missing."

            });

        }


        // Verify JWT Token

        const decoded = jwt.verify(

            token,

            process.env.JWT_SECRET

        );


        // Validate User ID

        const userId = decoded.id || decoded.userId;


        if (!userId || !mongoose.isValidObjectId(userId)) {

            return res.status(401).json({

                message: "Invalid authentication token."

            });

        }


        // Attach User Information

        req.user = {

            ...decoded,

            id: userId

        };


        next();

    } catch (error) {

        console.error("Authentication Error:", error.message);


        return res.status(401).json({

            message: "Invalid or expired token. Please login again."

        });

    }

}


module.exports = authMiddleware;