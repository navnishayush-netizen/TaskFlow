// ===============================
// HELPER FUNCTION
// ===============================

async function getResponseData(response) {
    try {
        return await response.json();
    } catch (error) {
        throw new Error("Invalid server response.");
    }
}


// ===============================
// LOGIN
// ===============================

const loginForm = document.getElementById("loginForm");

if (loginForm) {

    loginForm.addEventListener("submit", async (e) => {

        e.preventDefault();

        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;

        const message = document.getElementById("message");
        const submitBtn = loginForm.querySelector('button[type="submit"]');

        message.innerText = "";

        try {

            submitBtn.disabled = true;

            const response = await fetch("/api/auth/login", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ email, password })
            });

            const result = await getResponseData(response);

            if (!response.ok) {
                throw new Error(result.message || "Login failed.");
            }

            localStorage.setItem("taskflowToken", result.token);

            localStorage.setItem(
                "taskflowUser",
                JSON.stringify(result.user)
            );

            window.location.replace("/index.html");

        } catch (error) {

            message.innerText = error.message;

        } finally {

            submitBtn.disabled = false;

        }

    });

}


// ===============================
// REGISTER
// ===============================

const registerForm = document.getElementById("registerForm");

if (registerForm) {

    registerForm.addEventListener("submit", async (e) => {

        e.preventDefault();

        const name = document.getElementById("name").value.trim();
        const email = document.getElementById("email").value.trim();

        const password = document.getElementById("password").value;
        const confirmPassword = document.getElementById("confirmPassword").value;

        const message = document.getElementById("message");

        const submitBtn = registerForm.querySelector('button[type="submit"]');

        message.innerText = "";

        if (!name || !email || !password || !confirmPassword) {
            message.innerText = "Please fill all fields.";
            return;
        }

        if (password.length < 6) {
            message.innerText = "Password must be at least 6 characters.";
            return;
        }

        if (password !== confirmPassword) {
            message.innerText = "Passwords do not match!";
            return;
        }

        try {

            submitBtn.disabled = true;
            submitBtn.innerText = "Creating Account...";

            const response = await fetch("/api/auth/register", {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    name,
                    email,
                    password
                })

            });

            const result = await getResponseData(response);

            if (!response.ok) {
                throw new Error(result.message || "Registration failed.");
            }

            alert("Registration successful! Please login.");

            window.location.replace("/login.html");

        } catch (error) {

            message.innerText = error.message;

        } finally {

            submitBtn.disabled = false;
            submitBtn.innerText = "Create Account";

        }

    });

}


// ===============================
// USER PROFILE
// ===============================

const userName = document.getElementById("userName");
const userEmail = document.getElementById("userEmail");

const storedUser = localStorage.getItem("taskflowUser");

if (storedUser) {

    try {

        const user = JSON.parse(storedUser);

        if (userName) {
            userName.innerText = "Welcome, " + (user.name || "User");
        }

        if (userEmail) {
            userEmail.innerText = user.email || "";
        }

    } catch (error) {

        console.error(error);

    }

}


// ===============================
// LOGOUT
// ===============================

const logoutBtn = document.getElementById("logoutBtn");

if (logoutBtn) {

    logoutBtn.addEventListener("click", () => {

        if (!confirm("Are you sure you want to logout?")) {
            return;
        }

        localStorage.removeItem("taskflowToken");
        localStorage.removeItem("taskflowUser");

        window.location.replace("/login.html");

    });

}