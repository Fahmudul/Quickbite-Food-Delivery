// AUTH-02 Customer registration (QB-DEV-004, FR-01).
// The page checks the fields only to help the user; PHP checks them again
// and is the one that decides (the account is always a Customer).
import { apiRequest } from "../core/api.js";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^01[0-9]{9}$/;

const signupForm = document.getElementById("signupForm");
const signupButton = document.getElementById("signupBtn");
const formError = document.getElementById("formError");

// API field name => [input id, error element id]
const FIELDS = {
  full_name: ["fullName", "fullNameError"],
  email: ["email", "emailError"],
  phone: ["phone", "phoneError"],
  password: ["password", "passwordError"],
  confirm_password: ["confirmPassword", "confirmPasswordError"],
};

function value(id) {
  return document.getElementById(id).value;
}

function showErrors(errors) {
  for (const [name, text] of Object.entries(errors)) {
    if (FIELDS[name]) {
      document.getElementById(FIELDS[name][1]).textContent = text;
    }
  }
}

function clearErrors() {
  for (const [, errorId] of Object.values(FIELDS)) {
    document.getElementById(errorId).textContent = "";
  }
  formError.textContent = "";
}

function checkInBrowser(data) {
  const errors = {};

  if (data.full_name === "") {
    errors.full_name = "Full name is required.";
  }

  if (data.email === "") {
    errors.email = "Email is required.";
  } else if (!EMAIL_PATTERN.test(data.email)) {
    errors.email = "Enter a valid email address.";
  }

  if (data.phone === "") {
    errors.phone = "Phone number is required.";
  } else if (!PHONE_PATTERN.test(data.phone)) {
    errors.phone = "Enter an 11-digit number starting with 01.";
  }

  if (data.password === "") {
    errors.password = "Password is required.";
  } else if (data.password.length < 6) {
    errors.password = "Password must be at least 6 characters.";
  }

  if (data.confirm_password === "") {
    errors.confirm_password = "Please confirm your password.";
  } else if (data.confirm_password !== data.password) {
    errors.confirm_password = "Passwords do not match.";
  }

  return errors;
}

signupForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearErrors();

  const data = {
    full_name: value("fullName").trim(),
    email: value("email").trim(),
    phone: value("phone").trim(),
    password: value("password"),
    confirm_password: value("confirmPassword"),
  };

  const errors = checkInBrowser(data);
  if (Object.keys(errors).length > 0) {
    showErrors(errors);
    return;
  }

  // Disabled while waiting, so a double click creates one account.
  signupButton.disabled = true;

  try {
    await apiRequest("/auth/register", { method: "POST", body: data });
    window.location.href = "login.html";
  } catch (error) {
    showErrors(error.errors);
    formError.textContent = error.message;
    signupButton.disabled = false;
  }
});
