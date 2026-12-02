
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";

import {
    getAuth,
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    sendPasswordResetEmail,
    setPersistence,
    browserLocalPersistence,
    browserSessionPersistence,
    updateProfile
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

// Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyAU1ziME0VK6MmHtb8ULvu9aJTszyIYxTY",
    authDomain: "bsmart-415e8.firebaseapp.com",
    projectId: "bsmart-415e8",
    storageBucket: "bsmart-415e8.firebasestorage.app",
    messagingSenderId: "823194416440",
    appId: "1:823194416440:web:c0803c9a5a0d95196bbdcd",
    measurementId: "G-T0DRF6JF6N"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

// HTML elements
const loginForm = document.getElementById("loginForm");
const signupForm = document.getElementById("signupForm");
const message = document.getElementById("message");

const formTitle = document.getElementById("formTitle");
const formSubtitle = document.getElementById("formSubtitle");
const switchMessage = document.getElementById("switchMessage");
const switchButton = document.getElementById("switchButton");

let isSignup = false;

switchButton.addEventListener("click", function () {
    isSignup = !isSignup;
    message.textContent = "";

    if (isSignup) {
        loginForm.classList.add("hidden");
        signupForm.classList.remove("hidden");

        formTitle.textContent = "Create Account";
        formSubtitle.textContent = "Join BSmart and start your journey.";

        switchMessage.textContent = "Already have an account?";
        switchButton.textContent = "Login";
    } else {
        signupForm.classList.add("hidden");
        loginForm.classList.remove("hidden");

        formTitle.textContent = "Welcome Back!";
        formSubtitle.textContent =
            "Login to continue your learning journey.";

        switchMessage.textContent = "Don't have an account?";
        switchButton.textContent = "Sign Up";
    }
});


// Show / Hide password
window.togglePassword = function (inputId, button) {
    const input = document.getElementById(inputId);

    if (input.type === "password") {
        input.type = "text";
        button.textContent = "Hide";
    } else {
        input.type = "password";
        button.textContent = "Show";
    }
};

// Error messages
function showMessage(text, success = false) {
    message.textContent = text;
    message.style.color = success ? "#6ee7a0" : "#ff9292";
}

function getFriendlyError(error) {
    switch (error.code) {
        case "auth/email-already-in-use":
            return "This email is already registered.";
        case "auth/invalid-email":
            return "Please enter a valid email address.";
        case "auth/weak-password":
            return "Password should be at least 6 characters.";
        case "auth/invalid-credential":
            return "Incorrect email or password.";
        case "auth/user-not-found":
            return "No account found with this email.";
        case "auth/too-many-requests":
            return "Too many attempts. Please try again later.";
        case "auth/network-request-failed":
            return "Network error. Check your internet connection.";
        default:
            return error.message;
    }
}

// Signup
signupForm.addEventListener("submit", async function (e) {
    e.preventDefault();

    const name = document.getElementById("signupName").value.trim();
    const email = document.getElementById("signupEmail").value.trim();
    const password = document.getElementById("signupPassword").value;
    const confirmPassword = document.getElementById("confirmPassword").value;

    if (password !== confirmPassword) {
        showMessage("Passwords do not match!");
        return;
    }

    if (password.length < 6) {
        showMessage("Password must be at least 6 characters.");
        return;
    }

    try {
        showMessage("Creating your account...", true);

        const userCredential = await createUserWithEmailAndPassword(
            auth, email, password
        );

        await updateProfile(userCredential.user, {
            displayName: name
        });

        showMessage("Account created successfully!", true);

        // Open BSmart dashboard
        window.location.href = "index.html";

    } catch (error) {
        showMessage(getFriendlyError(error));
    }
});

// Login
loginForm.addEventListener("submit", async function (e) {
    e.preventDefault();

    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;
    const rememberMe = document.getElementById("rememberMe").checked;

    try {
        showMessage("Logging in...", true);

        // Remember me persistence
        await setPersistence(
            auth,
            rememberMe ? browserLocalPersistence : browserSessionPersistence
        );

        await signInWithEmailAndPassword(auth, email, password);

        showMessage("Login successful!", true);

        // Open BSmart dashboard
        window.location.href = "index.html";

    } catch (error) {
        showMessage(getFriendlyError(error));
    }
});

// Forgot password
document.getElementById("forgotPassword")
    .addEventListener("click", async function (e) {
        e.preventDefault();

        const email = document.getElementById("loginEmail").value.trim();

        if (!email) {
            showMessage("Enter your email first to reset password.");
            return;
        }

        try {
            await sendPasswordResetEmail(auth, email);
            showMessage("Password reset email sent. Check your inbox.", true);
        } catch (error) {
            showMessage(getFriendlyError(error));
        }
    });
