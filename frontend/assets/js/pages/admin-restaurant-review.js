/*
 * ADMIN-03 Restaurant Application Review (QB-DEV-009, SRS FR-03, BR-02).
 *
 * - Approve: no reason needed. The manager can then log in and set up the restaurant.
 * - Reject: a non-empty reason is required and saved with the application.
 * - A decided application is locked; the applicant is told by email.
 *
 * "Only Admin can approve/reject" must be enforced by the PHP API (NFR-01).
 * Sidebar navigation is built by assets/js/core/navigation.js.
 */
var MAX_REASON_LENGTH = 300;

var reviewLayout = document.getElementById("reviewLayout");
var notFound = document.getElementById("notFound");
var statusChip = document.getElementById("statusChip");
var reasonField = document.getElementById("reasonField");
var reasonInput = document.getElementById("rejectionReason");
var reasonError = document.getElementById("reasonError");
var approveBtn = document.getElementById("approveBtn");
var rejectBtn = document.getElementById("rejectBtn");
var messageBox = document.getElementById("messageBox");

var applicationId = new URLSearchParams(window.location.search).get("id");

function loadApplication() {
  var applications = qbGetRestaurantApplications();
  if (!applicationId) {
    // Opened from the screen list without an id: show the first pending application.
    for (var i = 0; i < applications.length; i++) {
      if (applications[i].status === "Pending") {
        applicationId = applications[i].id;
        break;
      }
    }
  }
  return qbFindRestaurantApplication(applications, applicationId);
}

function showStatus(application) {
  statusChip.textContent = application.status;
  statusChip.className = qbStatusChipClass(application.status);
}

function showApplication(application) {
  document.getElementById("restaurantName").textContent = application.restaurantName;
  document.getElementById("managerName").textContent = application.managerName;
  document.getElementById("managerEmail").textContent = application.email;
  document.getElementById("managerPhone").textContent = application.phone;
  document.getElementById("restaurantAddress").textContent = application.address;
  document.getElementById("submittedDate").textContent = application.date;
  reasonInput.value = application.rejectionReason || "";
  showStatus(application);
}

function showMessage(text, type) {
  messageBox.textContent = text;
  messageBox.className = "message-box " + type;
}

function lockReview() {
  approveBtn.disabled = true;
  rejectBtn.disabled = true;
  reasonInput.disabled = true;
}

function clearReasonError() {
  reasonError.textContent = "";
  reasonField.classList.remove("field-error");
}

function setReasonError(message) {
  reasonError.textContent = message;
  reasonField.classList.add("field-error");
  reasonInput.focus();
}

/* Saves a decision only if the application is still Pending (no double decisions). */
function saveDecision(status, reason) {
  var applications = qbGetRestaurantApplications();
  var application = qbFindRestaurantApplication(applications, applicationId);

  if (!application || application.status !== "Pending") {
    return null;
  }

  application.status = status;
  application.rejectionReason = reason;
  application.decidedAt = new Date().toISOString();
  qbSaveRestaurantApplications(applications);
  return application;
}

reasonInput.addEventListener("input", clearReasonError);

approveBtn.addEventListener("click", function () {
  clearReasonError();

  if (!confirm("Approve this restaurant application?")) {
    return;
  }

  var application = saveDecision("Approved", "");
  if (!application) {
    showMessage("This application has already been decided.", "message-info");
    lockReview();
    return;
  }

  showApplication(application);
  lockReview();
  showMessage("Application approved. " + application.restaurantName +
    " can now complete restaurant setup. An approval email was sent to " + application.email + ".", "message-success");
});

rejectBtn.addEventListener("click", function () {
  clearReasonError();

  var reason = reasonInput.value.trim();

  if (reason === "") {
    setReasonError("A rejection reason is required.");
    return;
  }
  if (reason.length > MAX_REASON_LENGTH) {
    setReasonError("Reason cannot be more than " + MAX_REASON_LENGTH + " characters.");
    return;
  }

  if (!confirm("Reject this restaurant application?")) {
    return;
  }

  var application = saveDecision("Rejected", reason);
  if (!application) {
    showMessage("This application has already been decided.", "message-info");
    lockReview();
    return;
  }

  showApplication(application);
  lockReview();
  showMessage("Application rejected. " + application.restaurantName +
    " cannot operate on QuickBite. A rejection email with the reason was sent to " + application.email + ".", "message-error");
});

var currentApplication = loadApplication();

if (!currentApplication) {
  reviewLayout.classList.add("hidden");
  notFound.classList.remove("hidden");
} else {
  showApplication(currentApplication);

  if (currentApplication.status !== "Pending") {
    lockReview();
    showMessage("This application has already been " + currentApplication.status.toLowerCase() + ".",
      currentApplication.status === "Approved" ? "message-success" : "message-error");
  }
}
