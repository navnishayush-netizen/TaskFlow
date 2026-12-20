// ==========================================
// TASKFLOW - MAIN JAVASCRIPT
// ==========================================


// ==========================================
// 1. AUTHENTICATION FETCH HANDLER
// ==========================================

const originalFetch = window.fetch.bind(window);

window.fetch = async function (url, options = {}) {

    const token = localStorage.getItem("taskflowToken");

    const headers = new Headers(options.headers || {});

    const requestURL = String(url);

    if (token && requestURL.startsWith("/api/")) {
        headers.set("Authorization", `Bearer ${token}`);
    }

    const response = await originalFetch(url, {
        ...options,
        headers
    });

    if (
        response.status === 401 &&
        requestURL.startsWith("/api/") &&
        !requestURL.startsWith("/api/auth/")
    ) {

        localStorage.removeItem("taskflowToken");
        localStorage.removeItem("taskflowUser");

        window.location.replace("/login.html");
    }

    return response;
};


// ==========================================
// 2. DOM ELEMENTS
// ==========================================

const modal = document.getElementById("taskModal");

const taskForm = document.getElementById("taskForm");

const addTaskBtn = document.getElementById("addTaskBtn");

const addTaskBtn2 = document.getElementById("addTaskBtn2");

const closeModal = document.getElementById("closeModal");

const taskList = document.getElementById("taskList");

const deadlineList = document.getElementById("deadlineList");

const notificationBtn = document.getElementById("notificationBtn");

const notificationPanel = document.getElementById("notificationPanel");

const notificationCount = document.getElementById("notificationCount");

const notificationList = document.getElementById("notificationList");

let editingTaskId = null;

let allTasks = [];

let productivityChart = null;


// ==========================================
// 3. DATE HELPERS
// ==========================================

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


function daysRemaining(deadline, today = getTodayDate()) {

    if (!deadline || !today) return 0;

    const date1 = new Date(`${deadline}T00:00:00Z`);

    const date2 = new Date(`${today}T00:00:00Z`);


    return Math.round(

        (date1 - date2) / (1000 * 60 * 60 * 24)

    );

}


function getDateBefore(days) {

    const date = new Date(`${getTodayDate()}T00:00:00Z`);

    date.setUTCDate(date.getUTCDate() - days);

    return date.toISOString().slice(0, 10);

}


// ==========================================
// 4. HTML ESCAPE FUNCTION
// ==========================================

function escapeHTML(value) {

    return String(value ?? "").replace(/[&<>"']/g, char => ({

        "&": "&amp;",

        "<": "&lt;",

        ">": "&gt;",

        '"': "&quot;",

        "'": "&#039;"

    })[char]);

}


// ==========================================
// 5. OPEN TASK MODAL
// ==========================================

function openTaskModal() {

    if (!modal || !taskForm) return;

    editingTaskId = null;

    taskForm.reset();


    const modalTitle = document.getElementById("modalTitle");

    if (modalTitle) {

        modalTitle.innerText = "Add New Task";

    }


    document.getElementById("startDate").value = getTodayDate();

    document.getElementById("totalWork").value = 1;

    document.getElementById("unitName").value = "Tasks";

    document.getElementById("dailyHours").value = 1;


    modal.style.display = "flex";

}


if (addTaskBtn) {

    addTaskBtn.addEventListener("click", openTaskModal);

}


if (addTaskBtn2) {

    addTaskBtn2.addEventListener("click", openTaskModal);

}


// ==========================================
// 6. CLOSE TASK MODAL
// ==========================================

if (closeModal && modal) {

    closeModal.addEventListener("click", () => {

        modal.style.display = "none";

    });

}


window.addEventListener("click", (event) => {

    if (event.target === modal) {

        modal.style.display = "none";

    }

});


// ==========================================
// 7. FETCH ALL TASKS
// ==========================================

async function fetchTasks() {

    try {

        const response = await fetch("/api/tasks");


        if (!response.ok) {

            throw new Error("Unable to fetch tasks.");

        }


        const tasks = await response.json();


        if (!Array.isArray(tasks)) {

            throw new Error("Invalid task response.");

        }


        allTasks = tasks;


        renderTasks(tasks);

        renderDeadlines(tasks);

        updateStatistics(tasks);

        updateProductivityChart(tasks);


    } catch (error) {

        console.error("Task Fetch Error:", error);


        if (taskList) {

            taskList.innerHTML = `

                <p class="empty-message">

                    Unable to load tasks. Please refresh the page.

                </p>

            `;

        }

    }

}


// ==========================================
// 8. ADD OR UPDATE TASK
// ==========================================

if (taskForm) {

    taskForm.addEventListener("submit", async (event) => {

        event.preventDefault();


        const taskData = {

            title: document.getElementById("title").value.trim(),

            description: document.getElementById("description").value.trim(),

            category: document.getElementById("category").value,

            startDate: document.getElementById("startDate").value,

            deadline: document.getElementById("deadline").value,

            estimatedDays: Number(
                document.getElementById("estimatedDays").value
            ),

            dailyHours: Number(
                document.getElementById("dailyHours").value
            ),

            dailyTarget: document.getElementById("dailyTarget").value,

            priority: document.getElementById("priority").value,

            totalWork: Number(
                document.getElementById("totalWork").value
            ),

            unitName: document.getElementById("unitName").value.trim()

        };


        // Preserve existing progress during editing

        if (editingTaskId) {

            delete taskData.completedWork;

        } else {

            taskData.completedWork = 0;

        }


        // Validate title

        if (!taskData.title) {

            alert("Please enter a task title.");

            return;

        }


        // Validate dates

        if (!taskData.startDate || !taskData.deadline) {

            alert("Please select start date and deadline.");

            return;

        }


        if (taskData.startDate > taskData.deadline) {

            alert("Deadline cannot be before start date.");

            return;

        }


        // Validate total work

        if (
            !Number.isInteger(taskData.totalWork) ||
            taskData.totalWork < 1
        ) {

            alert("Total work must be at least 1.");

            return;

        }


        // Validate estimated days

        if (
            !Number.isInteger(taskData.estimatedDays) ||
            taskData.estimatedDays < 1
        ) {

            alert("Estimated days must be at least 1.");

            return;

        }


        // Validate daily hours

        if (
            !Number.isFinite(taskData.dailyHours) ||
            taskData.dailyHours <= 0
        ) {

            alert("Daily hours must be greater than 0.");

            return;

        }


        try {

            const url = editingTaskId

                ? `/api/tasks/${editingTaskId}`

                : "/api/tasks";


            const method = editingTaskId ? "PATCH" : "POST";


            const response = await fetch(url, {

                method,

                headers: {

                    "Content-Type": "application/json"

                },

                body: JSON.stringify(taskData)

            });


            const result = await response.json();


            if (!response.ok) {

                throw new Error(

                    result.message || "Unable to save task."

                );

            }


            alert(

                editingTaskId

                    ? "Task updated successfully!"

                    : "Task added successfully!"

            );


            taskForm.reset();

            modal.style.display = "none";

            editingTaskId = null;


            await fetchTasks();

        } catch (error) {

            alert(error.message);

        }

    });

}


// ==========================================
// 9. RENDER TASKS
// ==========================================

function renderTasks(tasks) {

    if (!taskList) return;


    if (tasks.length === 0) {

        taskList.innerHTML = `

            <p class="empty-message">

                No tasks available. Add your first task!

            </p>

        `;

        return;

    }


    const today = getTodayDate();


    taskList.innerHTML = tasks.map(task => {

        const total = Number(task.totalWork) || 1;

        const completed = Number(task.completedWork) || 0;


        const percentage = Math.min(

            100,

            Math.max(0, (completed / total) * 100)

        );


        const projectedDeadline =

            task.revisedDeadline || task.deadline;


        const remaining = daysRemaining(

            projectedDeadline,

            today

        );


        let statusClass = "pending";

        let statusText = task.status || "Pending";


        if (task.status === "Completed") {

            statusClass = "completed";

        }

        else if (remaining < 0) {

            statusClass = "overdue";

            statusText = "Overdue";

        }

        else if (task.status === "In Progress") {

            statusClass = "progress";

        }


        let remainingText = "";


        if (task.status === "Completed") {

            remainingText = "Task Completed";

        }

        else if (remaining < 0) {

            remainingText = `Overdue by ${Math.abs(remaining)} day(s)`;

        }

        else if (remaining === 0) {

            remainingText = "Due Today";

        }

        else {

            remainingText = `${remaining} day(s) remaining`;

        }


        return `

            <div class="task-item">

                <div class="task-details">

                    <h4>${escapeHTML(task.title)}</h4>

                    <p>

                        ${escapeHTML(task.category)}

                        ·

                        ${escapeHTML(task.priority)}

                    </p>

                    <p>

                        Original Deadline:

                        ${escapeHTML(task.deadline)}

                    </p>

                    <p>${remainingText}</p>


                    ${

                        task.revisedDeadline && task.status !== "Completed"

                        ? `

                            <p style="color:#dc2626;">

                                Projected Completion:

                                ${escapeHTML(task.revisedDeadline)}

                            </p>

                        `

                        : ""

                    }


                    <p>

                        Progress:

                        ${completed}/${total}

                        ${escapeHTML(task.unitName || "Tasks")}

                    </p>


                    <div style="

                        width:200px;

                        max-width:100%;

                        height:8px;

                        background:#e5e7eb;

                        border-radius:10px;

                        overflow:hidden;

                        margin-top:8px;

                    ">

                        <div style="

                            width:${percentage}%;

                            height:100%;

                            background:#16a34a;

                        "></div>

                    </div>


                    <span class="status ${statusClass}">

                        ${escapeHTML(statusText)}

                    </span>

                </div>


                <div class="task-actions">

                    <button

                        class="edit-btn"

                        onclick="editTask('${task._id}')"

                    >

                        Edit

                    </button>


                    ${

                        task.status !== "Completed"

                        ? `

                            <button

                                class="complete-btn"

                                onclick="updateProgress(

                                    '${task._id}',

                                    ${completed},

                                    ${total}

                                )"

                            >

                                Progress

                            </button>


                            <button

                                class="complete-btn"

                                onclick="completeTask('${task._id}')"

                            >

                                Complete

                            </button>

                        `

                        : ""

                    }


                    <button

                        class="delete-btn"

                        onclick="deleteTask('${task._id}')"

                    >

                        Delete

                    </button>

                </div>

            </div>

        `;

    }).join("");

}


// ==========================================
// 10. UPDATE DASHBOARD STATISTICS
// ==========================================

function updateStatistics(tasks) {

    const statCards = document.querySelectorAll(".stat-card h2");


    if (statCards.length < 4) return;


    const today = getTodayDate();


    const completedTasks = tasks.filter(

        task => task.status === "Completed"

    );


    const activeTasks = tasks.filter(

        task => task.status !== "Completed"

    );


    const overdueTasks = activeTasks.filter(task => {

        const deadline = task.revisedDeadline || task.deadline;

        return deadline < today;

    });


    const inProgressTasks = activeTasks.filter(

        task => task.status === "In Progress"

    );


    statCards[0].innerText = tasks.length;

    statCards[1].innerText = completedTasks.length;

    statCards[2].innerText = inProgressTasks.length;

    statCards[3].innerText = overdueTasks.length;


    const completionPercentage = tasks.length

        ? Math.round(

            (completedTasks.length / tasks.length) * 100

        )

        : 0;


    const smallTexts = document.querySelectorAll(".stat-card small");


    if (smallTexts.length >= 4) {

        smallTexts[0].innerText = "All your tasks";

        smallTexts[1].innerText =

            `${completionPercentage}% completion`;

        smallTexts[2].innerText = "Currently working";

        smallTexts[3].innerText = "Needs attention";

    }

}


// ==========================================
// 11. UPCOMING DEADLINES
// ==========================================

function renderDeadlines(tasks) {

    if (!deadlineList) return;


    const today = getTodayDate();


    const upcomingTasks = tasks

        .filter(task => task.status !== "Completed")

        .filter(task => {

            const deadline =

                task.revisedDeadline || task.deadline;

            return deadline >= today;

        })

        .sort((a, b) => {

            const dateA = a.revisedDeadline || a.deadline;

            const dateB = b.revisedDeadline || b.deadline;

            return dateA.localeCompare(dateB);

        })

        .slice(0, 5);


    if (upcomingTasks.length === 0) {

        deadlineList.innerHTML = `

            <p class="empty-message">

                No upcoming deadlines.

            </p>

        `;

        return;

    }


    deadlineList.innerHTML = upcomingTasks.map(task => {

        const deadline =

            task.revisedDeadline || task.deadline;


        const remaining = daysRemaining(deadline, today);


        const text = remaining === 0

            ? "Due Today"

            : `${remaining} days left`;


        return `

            <div class="deadline-item">

                <div>

                    <h4>${escapeHTML(task.title)}</h4>

                    <p>${escapeHTML(deadline)}</p>

                </div>

                <span>${text}</span>

            </div>

        `;

    }).join("");

}


// ==========================================
// 12. PRODUCTIVITY CHART
// ==========================================

function updateProductivityChart(tasks) {

    const canvas = document.getElementById("productivityChart");


    if (!canvas || typeof Chart === "undefined") return;


    const labels = [];

    const completedCounts = [];


    for (let i = 6; i >= 0; i--) {

        const dateString = getDateBefore(i);


        const date = new Date(`${dateString}T00:00:00Z`);


        labels.push(

            new Intl.DateTimeFormat("en-US", {

                timeZone: "UTC",

                weekday: "short"

            }).format(date)

        );


        const count = tasks.filter(task => {

            if (!task.completedAt) return false;


            const completedDate = new Date(task.completedAt);


            const indiaDate = new Intl.DateTimeFormat("en-CA", {

                timeZone: "Asia/Kolkata",

                year: "numeric",

                month: "2-digit",

                day: "2-digit"

            }).format(completedDate);


            return indiaDate === dateString;

        }).length;


        completedCounts.push(count);

    }


    if (productivityChart) {

        productivityChart.destroy();

    }


    productivityChart = new Chart(canvas, {

        type: "bar",

        data: {

            labels,

            datasets: [{

                label: "Completed Tasks",

                data: completedCounts,

                backgroundColor: "#4f46e5",

                borderRadius: 6

            }]

        },

        options: {

            responsive: true,

            maintainAspectRatio: false,

            scales: {

                y: {

                    beginAtZero: true,

                    ticks: {

                        precision: 0

                    }

                }

            },

            plugins: {

                legend: {

                    display: false

                }

            }

        }

    });

}


// ==========================================
// 13. EDIT TASK
// ==========================================

async function editTask(id) {

    try {

        const task = allTasks.find(t => t._id === id);


        if (!task) {

            throw new Error("Task not found.");

        }


        editingTaskId = id;


        document.getElementById("title").value =

            task.title || "";


        document.getElementById("description").value =

            task.description || "";


        document.getElementById("category").value =

            task.category || "Other";


        document.getElementById("startDate").value =

            task.startDate?.substring(0, 10) || "";


        document.getElementById("deadline").value =

            task.deadline?.substring(0, 10) || "";


        document.getElementById("estimatedDays").value =

            task.estimatedDays || 1;


        document.getElementById("dailyHours").value =

            task.dailyHours || 1;


        document.getElementById("dailyTarget").value =

            task.dailyTarget || "";


        document.getElementById("priority").value =

            task.priority || "Medium";


        document.getElementById("totalWork").value =

            task.totalWork || 1;


        document.getElementById("unitName").value =

            task.unitName || "Tasks";


        document.getElementById("modalTitle").innerText =

            "Edit Task";


        modal.style.display = "flex";


    } catch (error) {

        alert(error.message);

    }

}


// ==========================================
// 14. COMPLETE TASK
// ==========================================

async function completeTask(id) {

    const confirmComplete = confirm(

        "Are you sure you want to complete this task?"

    );


    if (!confirmComplete) return;


    try {

        const response = await fetch(`/api/tasks/${id}`, {

            method: "PATCH",

            headers: {

                "Content-Type": "application/json"

            },

            body: JSON.stringify({

                status: "Completed"

            })

        });


        const result = await response.json();


        if (!response.ok) {

            throw new Error(

                result.message || "Unable to complete task."

            );

        }


        alert("Task completed successfully!");


        await fetchTasks();

    } catch (error) {

        alert(error.message);

    }

}


// ==========================================
// 15. DELETE TASK
// ==========================================

async function deleteTask(id) {

    const confirmDelete = confirm(

        "Are you sure you want to delete this task?"

    );


    if (!confirmDelete) return;


    try {

        const response = await fetch(`/api/tasks/${id}`, {

            method: "DELETE"

        });


        const result = await response.json();


        if (!response.ok) {

            throw new Error(

                result.message || "Unable to delete task."

            );

        }


        alert("Task deleted successfully!");


        await fetchTasks();

        await fetchNotifications();

    } catch (error) {

        alert(error.message);

    }

}


// ==========================================
// 16. UPDATE TASK PROGRESS
// ==========================================

async function updateProgress(id, current, total) {

    const value = prompt(

        `Enter completed work (0-${total}):`,

        current

    );


    if (value === null) return;


    if (value.trim() === "") {

        alert("Please enter a value.");

        return;

    }


    const completedWork = Number(value);


    if (

        !Number.isInteger(completedWork) ||

        completedWork < 0 ||

        completedWork > total

    ) {

        alert("Please enter a valid number.");

        return;

    }


    try {

        const response = await fetch(

            `/api/tasks/${id}/progress`,

            {

                method: "PATCH",

                headers: {

                    "Content-Type": "application/json"

                },

                body: JSON.stringify({

                    completedWork

                })

            }

        );


        const result = await response.json();


        if (!response.ok) {

            throw new Error(

                result.message || "Unable to update progress."

            );

        }


        alert("Progress updated successfully!");


        await fetchTasks();

    } catch (error) {

        alert(error.message);

    }

}


// ==========================================
// 17. NOTIFICATION BUTTON
// ==========================================

if (notificationBtn && notificationPanel) {

    notificationBtn.addEventListener("click", () => {

        const isHidden =

            notificationPanel.style.display === "none" ||

            notificationPanel.style.display === "";


        notificationPanel.style.display =

            isHidden ? "block" : "none";


        if (isHidden) {

            fetchNotifications();

        }

    });

}


// ==========================================
// 18. FETCH NOTIFICATIONS
// ==========================================

async function fetchNotifications() {

    if (!notificationList) return;


    try {

        const response = await fetch("/api/notifications");


        if (!response.ok) {

            throw new Error("Unable to fetch notifications.");

        }


        const notifications = await response.json();


        if (!Array.isArray(notifications)) {

            throw new Error("Invalid notification response.");

        }


        const unread = notifications.filter(

            notification => !notification.isRead

        );


        if (notificationCount) {

            notificationCount.innerText = unread.length;

            notificationCount.style.display =

                unread.length > 0 ? "inline-block" : "none";

        }


        if (notifications.length === 0) {

            notificationList.innerHTML = `

                <p class="empty-message">

                    No notifications yet.

                </p>

            `;

            return;

        }


        notificationList.innerHTML = notifications.map(notification => `

            <div class="notification-item">

                <h4>${escapeHTML(notification.title)}</h4>

                <p>${escapeHTML(notification.message)}</p>

                <small>${escapeHTML(notification.type)}</small>


                ${

                    !notification.isRead

                    ? `

                        <button

                            onclick="markNotificationRead('${notification._id}')"

                        >

                            Mark as Read

                        </button>

                    `

                    : "<span>Read</span>"

                }

            </div>

        `).join("");


    } catch (error) {

        console.error("Notification Error:", error);

        notificationList.innerHTML = `

            <p class="empty-message">

                Unable to load notifications.

            </p>

        `;

    }

}


// ==========================================
// 19. MARK NOTIFICATION AS READ
// ==========================================

async function markNotificationRead(id) {

    try {

        const response = await fetch(

            `/api/notifications/${id}/read`,

            {

                method: "PATCH"

            }

        );


        const result = await response.json();


        if (!response.ok) {

            throw new Error(

                result.message || "Unable to update notification."

            );

        }


        await fetchNotifications();

    } catch (error) {

        alert(error.message);

    }

}


// ==========================================
// 20. INITIAL LOAD
// ==========================================

document.addEventListener("DOMContentLoaded", async () => {

    await fetchTasks();

    await fetchNotifications();

});


// ==========================================
// END OF TASKFLOW JAVASCRIPT
// =========================================