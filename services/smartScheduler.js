// ===============================
// CONSTANTS
// ===============================

const DAY_IN_MS = 24 * 60 * 60 * 1000;

const TIMEZONE = "Asia/Kolkata";


// ===============================
// DATE HELPERS
// ===============================

// Get today's date in India

function getToday() {

    const parts = new Intl.DateTimeFormat("en-CA", {

        timeZone: TIMEZONE,
        year: "numeric",
        month: "2-digit",
        day: "2-digit"

    }).formatToParts(new Date());

    const year = parts.find(p => p.type === "year").value;
    const month = parts.find(p => p.type === "month").value;
    const day = parts.find(p => p.type === "day").value;

    return `${year}-${month}-${day}`;

}


// Validate and parse date

function parseDate(dateString) {

    if (
        typeof dateString !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(dateString)
    ) {

        throw new Error("Invalid date format. Use YYYY-MM-DD.");

    }

    const date = new Date(`${dateString}T00:00:00.000Z`);

    if (
        isNaN(date.getTime()) ||
        date.toISOString().slice(0, 10) !== dateString
    ) {

        throw new Error("Invalid calendar date.");

    }

    return date;

}


// Add days to a date

function addDays(dateString, days) {

    const date = parseDate(dateString);

    date.setUTCDate(date.getUTCDate() + days);

    return date.toISOString().slice(0, 10);

}


// Calculate difference between dates

function getDaysDifference(startDate, endDate) {

    const start = parseDate(startDate);
    const end = parseDate(endDate);

    return Math.round(
        (end.getTime() - start.getTime()) / DAY_IN_MS
    );

}


// ===============================
// SMART DEADLINE CALCULATOR
// ===============================

function calculateDeadline(task) {

    const today = getToday();

    const totalWork = Number(task.totalWork);
    const completedWork = Number(task.completedWork);
    const estimatedDays = Number(task.estimatedDays);


    // Validate task data

    if (
        !task.startDate ||
        !task.deadline ||
        !Number.isFinite(totalWork) ||
        !Number.isFinite(completedWork) ||
        !Number.isFinite(estimatedDays) ||
        totalWork <= 0 ||
        completedWork < 0 ||
        completedWork > totalWork ||
        estimatedDays <= 0
    ) {

        throw new Error("Invalid task data for deadline calculation.");

    }


    // Validate dates

    parseDate(task.startDate);
    parseDate(task.deadline);

    if (task.startDate > task.deadline) {

        throw new Error("Start date cannot be after deadline.");

    }

    if (task.startDate > today) {

        throw new Error("Task start date cannot be in the future.");

    }


    // Calculate remaining work

    const remainingWork = totalWork - completedWork;


    // ===============================
    // TASK COMPLETED
    // ===============================

    if (remainingWork === 0) {

        return {

            remainingDays: 0,

            revisedDeadline: today,

            isDelayed: false

        };

    }


    // ===============================
    // ELAPSED DAYS
    // ===============================

    const elapsedDays = Math.max(

        1,

        getDaysDifference(task.startDate, today) + 1

    );


    let remainingDays;


    // ===============================
    // ACTUAL WORKING SPEED
    // ===============================

    if (completedWork > 0) {

        const actualRate = completedWork / elapsedDays;

        remainingDays = Math.ceil(
            remainingWork / actualRate
        );

    }


    // ===============================
    // ESTIMATED WORKING SPEED
    // ===============================

    else {

        const estimatedDailyRate = totalWork / estimatedDays;

        remainingDays = Math.ceil(
            remainingWork / estimatedDailyRate
        );

    }


    // Minimum one day for incomplete work

    remainingDays = Math.max(1, remainingDays);


    // ===============================
    // REVISED DEADLINE
    // ===============================

    const revisedDeadline = addDays(
        today,
        remainingDays
    );


    // ===============================
    // DELAY CHECK
    // ===============================

    const isDelayed = revisedDeadline > task.deadline;


    // ===============================
    // RETURN RESULT
    // ===============================

    return {

        remainingDays,

        revisedDeadline,

        isDelayed

    };

}


// ===============================
// EXPORT
// ===============================

module.exports = calculateDeadline;