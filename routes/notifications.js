// ===============================
// IMPORTS
// ===============================

const express = require("express");
const mongoose = require("mongoose");

const router = express.Router();

const Notification = require("../models/Notification");


// ===============================
// GET ALL NOTIFICATIONS
// ===============================

router.get("/", async (req, res) => {

    try {

        const notifications = await Notification.find({

            user: req.user.id

        }).sort({

            createdAt: -1

        });


        res.status(200).json(notifications);

    } catch (error) {

        console.error("Fetch Notifications Error:", error);

        res.status(500).json({

            message: "Unable to fetch notifications."

        });

    }

});


// ===============================
// GET UNREAD NOTIFICATIONS COUNT
// ===============================

router.get("/unread-count", async (req, res) => {

    try {

        const count = await Notification.countDocuments({

            user: req.user.id,

            isRead: false

        });


        res.status(200).json({

            unreadCount: count

        });

    } catch (error) {

        console.error("Unread Count Error:", error);

        res.status(500).json({

            message: "Unable to fetch unread count."

        });

    }

});


// ===============================
// MARK NOTIFICATION AS READ
// ===============================

router.patch("/:id/read", async (req, res) => {

    try {

        const { id } = req.params;


        if (!mongoose.isValidObjectId(id)) {

            return res.status(400).json({

                message: "Invalid notification ID."

            });

        }


        const notification = await Notification.findOneAndUpdate(

            {

                _id: id,

                user: req.user.id

            },

            {

                isRead: true

            },

            {

                new: true,

                runValidators: true

            }

        );


        if (!notification) {

            return res.status(404).json({

                message: "Notification not found."

            });

        }


        res.status(200).json({

            message: "Notification marked as read.",

            notification

        });

    } catch (error) {

        console.error("Mark Read Error:", error);

        res.status(500).json({

            message: "Unable to update notification."

        });

    }

});


// ===============================
// MARK ALL NOTIFICATIONS AS READ
// ===============================

router.patch("/read-all", async (req, res) => {

    try {

        const result = await Notification.updateMany(

            {

                user: req.user.id,

                isRead: false

            },

            {

                $set: {

                    isRead: true

                }

            }

        );


        res.status(200).json({

            message: "All notifications marked as read.",

            modifiedCount: result.modifiedCount

        });

    } catch (error) {

        console.error("Mark All Read Error:", error);

        res.status(500).json({

            message: "Unable to update notifications."

        });

    }

});


// ===============================
// DELETE NOTIFICATION
// ===============================

router.delete("/:id", async (req, res) => {

    try {

        const { id } = req.params;


        if (!mongoose.isValidObjectId(id)) {

            return res.status(400).json({

                message: "Invalid notification ID."

            });

        }


        const notification = await Notification.findOneAndDelete({

            _id: id,

            user: req.user.id

        });


        if (!notification) {

            return res.status(404).json({

                message: "Notification not found."

            });

        }


        res.status(200).json({

            message: "Notification deleted successfully."

        });

    } catch (error) {

        console.error("Delete Notification Error:", error);

        res.status(500).json({

            message: "Unable to delete notification."

        });

    }

});


// ===============================
// EXPORT
// ===============================

module.exports = router;