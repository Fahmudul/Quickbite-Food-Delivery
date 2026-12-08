/*
 * AUTH-03 Restaurant Manager Application (QB-DEV-009, SRS FR-02).
 *
 * A new application is saved with status Pending. The applicant cannot run a
 * restaurant until an administrator approves it on ADMIN-03.
 * Field rules match the rider application (AUTH-04) so both forms behave the same.
 */
var formView = document.getElementById("formView");
var successView = document.getElementById("successView");
var successText = document.getElementById("successText");
var applicationForm = document.getElementById("applicationForm");
var formError = document.getElementById("formError");

var inputs = {
  managerName: document.getElementById("managerName"),
  email: document.getElementById("email"),
  phone: document.getElementById("phone"),
  restaurantName: document.getElementById("restaurantName"),
  address: document.getElementById("address"),
  password: document.getElementById("password")
};

var fieldIds = ["managerName", "email", "phone", "restaurantName", "address", "password"];

function setError(name, message) {
  document.getElementById(name + "Error").textContent = message;
  document.getElementById(name + "Field").classList.add("field-error");
}

function clearErrors() {
  formError.textContent = "";
  for (var i = 0; i < fieldIds.length; i++) {
    document.getElementById(fieldIds[i] + "Error").textContent = "";
    document.getElementById(fieldIds[i] + "Field").classList.remove("field-error");
  }
}

function checkPassword(password) {
  if (password === "") {
    return "Password is required.";
  }
  if (password.length < 8) {
    return "Password must be at least 8 characters.";
  }
  if (password.length > 64) {
    return "Password cannot be more than 64 characters.";
  }
  if (password.indexOf(" ") !== -1) {
    return "Password cannot contain spaces.";
  }
  if (!/[A-Z]/.test(password)) {
    return "Password must have at least one uppercase letter.";
  }
  if (!/[a-z]/.test(password)) {
    return "Password must have at least one lowercase letter.";
  }
  if (!/[0-9]/.test(password)) {
    return "Password must have at least one number.";
  }
  return "";
}

function validateForm(values) {
  var valid = true;

  if (values.managerName === "") {
    setError("managerName", "Manager name is required.");
    valid = false;
  } else if (values.managerName.length < 3 || values.managerName.length > 50) {
    setError("managerName", "Name must be between 3 and 50 characters.");
    valid = false;
  } else if (!/^[A-Za-z .'-]+$/.test(values.managerName)) {
    setError("managerName", "Name can only contain letters and spaces.");
    valid = false;
  }

  if (values.email === "") {
    setError("email", "Email is required.");
    valid = false;
  } else if (values.email.length > 100) {
    setError("email", "Email is too long.");
    valid = false;
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
    setError("email", "Please enter a valid email address.");
    valid = false;
  }

  if (values.phone === "") {
    setError("phone", "Phone number is required.");
    valid = false;
  } else if (!/^(\+88)?01[3-9][0-9]{8}$/.test(values.phone)) {
    setError("phone", "Enter a valid phone number, e.g. 01712345678.");
    valid = false;
  }

  if (values.restaurantName === "") {
    setError("restaurantName", "Restaurant name is required.");
    valid = false;
  } else if (values.restaurantName.length < 2 || values.restaurantName.length > 60) {
    setError("restaurantName", "Restaurant name must be between 2 and 60 characters.");
    valid = false;
  }

  if (values.address === "") {
    setError("address", "Restaurant address is required.");
    valid = false;
  } else if (values.address.length < 5 || values.address.length > 150) {
    setError("address", "Address must be between 5 and 150 characters.");
    valid = false;
  }

  var passwordMessage = checkPassword(values.password);
  if (passwordMessage !== "") {
    setError("password", passwordMessage);
    valid = false;
  }

  return valid;
}

function todayLabel() {
  return new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

for (var i = 0; i < fieldIds.length; i++) {
  inputs[fieldIds[i]].addEventListener("input", clearErrors);
}

applicationForm.addEventListener("submit", function (event) {
  event.preventDefault();
  clearErrors();

  var values = {
    managerName: inputs.managerName.value.trim(),
    email: inputs.email.value.trim(),
    phone: inputs.phone.value.trim(),
    restaurantName: inputs.restaurantName.value.trim().replace(/\s+/g, " "),
    address: inputs.address.value.trim().replace(/\s+/g, " "),
    password: inputs.password.value
  };

  if (!validateForm(values)) {
    return;
  }

  // One restaurant has exactly one manager account (SRS 1.3): one application per email.
  if (qbFindApplicationByEmail(values.email)) {
    setError("email", "An application with this email already exists. Log in to check its status.");
    return;
  }

  var applications = qbGetRestaurantApplications();
  applications.unshift({
    id: "app-" + Date.now(),
    restaurantName: values.restaurantName,
    managerName: values.managerName,
    email: values.email.toLowerCase(),
    phone: values.phone,
    address: values.address,
    // Demo only: the PHP backend must store a password_hash() value (SRS NFR-01).
    password: values.password,
    date: todayLabel(),
    status: "Pending",
    rejectionReason: ""
  });
  qbSaveRestaurantApplications(applications);

  inputs.password.value = "";
  successText.textContent = "Your application for " + values.restaurantName +
    " is Pending. An administrator will review it, and you will receive an email with the decision.";
  formView.classList.add("hidden");
  successView.classList.remove("hidden");
});
