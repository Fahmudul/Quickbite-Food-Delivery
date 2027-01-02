// AUTH-01 Login (QB-DEV-004, FR-04).
// The page checks the fields only to help the user; PHP checks the password,
// the account status and the application status (FR-02).
import { apiRequest } from "../core/api.js";

// Where each role goes after logging in (SRS 2.1: each role has its own dashboard).
const ROLE_HOME = {
  Customer: "../customer/restaurant-discovery.html",
  "Restaurant Manager": "../restaurant/manager-dashboard.html",
  "Delivery Rider": "../rider/rider-dashboard.html",
  Administrator: "../admin/admin-dashboard.html",
  Auditor: "../auditor/auditor-dashboard.html",
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const loginForm = document.getElementById("loginForm");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const loginButton = document.getElementById("loginBtn");
const emailError = document.getElementById("emailError");
const passwordError = document.getElementById("passwordError");
const formError = document.getElementById("formError");

function clearErrors() {
  emailError.textContent = "";
  passwordError.textContent = "";
  formError.textContent = "";
}

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearErrors();

  const email = emailInput.value.trim();
  const password = passwordInput.value;
  let isValid = true;

  if (email === "") {
    emailError.textContent = "Email is required.";
    isValid = false;
  } else if (!EMAIL_PATTERN.test(email)) {
    emailError.textContent = "Enter a valid email address.";
    isValid = false;
  }

  if (password === "") {
    passwordError.textContent = "Password is required.";
    isValid = false;
  }

  if (!isValid) {
    return;
  }

  // Disabled while waiting, so a double click sends one login.
  loginButton.disabled = true;

  try {
    const result = await apiRequest("/auth/login", { method: "POST", body: { email, password } });
    const home = ROLE_HOME[result.data.user.role];
    window.location.href = home || "../../index.html";
  } catch (error) {
    // 401 wrong email or password, 403 disabled or Pending/Rejected application.
    emailError.textContent = error.errors.email || "";
    passwordError.textContent = error.errors.password || "";
    formError.textContent = error.message;
    loginButton.disabled = false;
  }
});
