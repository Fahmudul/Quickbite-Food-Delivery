// AUD-03 Create or edit an audit schedule (FR-34, FR-36).
// Without ?id= it creates a schedule; with ?id=5 it edits audit 5 while it is Scheduled.
// The browser checks only help the user: PHP checks every rule again.
import { apiRequest } from "../core/api.js";
import { requireRole } from "../core/session.js";
import { createElement, hideMessage, showMessage, toDateTimeInputValue } from "../features/audits/audit-display.js";

const FIELDS = ["title", "audit_type", "restaurant_id", "scheduled_at", "notes"];

const form = document.getElementById("scheduleForm");
const formFields = document.getElementById("formFields");
const saveButton = document.getElementById("saveButton");
const formMessage = document.getElementById("formMessage");
const restaurantSelect = document.getElementById("restaurant_id");
const dateInput = document.getElementById("scheduled_at");

const auditId = new URLSearchParams(window.location.search).get("id");

async function loadRestaurants() {
  const result = await apiRequest("/audits/restaurants");
  for (const restaurant of result.data) {
    const option = createElement("option", null, restaurant.name);
    option.value = restaurant.restaurant_id;
    restaurantSelect.append(option);
  }
}

async function loadAuditToEdit() {
  const result = await apiRequest(`/audits?id=${encodeURIComponent(auditId)}`);
  const audit = result.data;

  if (audit.audit_status !== "Scheduled") {
    showMessage(formMessage, "info", `This audit is ${audit.audit_status} and can no longer be edited.`);
    return false;
  }

  document.getElementById("title").value = audit.title;
  document.getElementById("audit_type").value = audit.audit_type;
  document.getElementById("notes").value = audit.notes || "";
  dateInput.value = toDateTimeInputValue(audit.scheduled_at);

  // If the restaurant is no longer approved it is not in the list: show it anyway,
  // so the auditor sees why saving is refused and can choose another one.
  if (!restaurantSelect.querySelector(`option[value="${audit.restaurant_id}"]`)) {
    const option = createElement("option", null, `${audit.restaurant_name} (not approved)`);
    option.value = audit.restaurant_id;
    restaurantSelect.append(option);
  }
  restaurantSelect.value = String(audit.restaurant_id);

  return true;
}

function clearErrors() {
  for (const name of FIELDS) {
    document.getElementById(`${name}Field`).classList.remove("field-error");
    document.getElementById(`${name}Error`).textContent = "";
  }
  hideMessage(formMessage);
}

function showErrors(errors) {
  for (const [name, text] of Object.entries(errors)) {
    const field = document.getElementById(`${name}Field`);
    const error = document.getElementById(`${name}Error`);
    if (field && error) {
      field.classList.add("field-error");
      error.textContent = text;
    }
  }
}

// Quick checks before sending, with the same words PHP uses.
function checkInBrowser(data) {
  const errors = {};
  if (data.title === "") {
    errors.title = "Title is required.";
  }
  if (data.audit_type === "") {
    errors.audit_type = "Choose an audit type.";
  }
  if (data.restaurant_id === "") {
    errors.restaurant_id = "Choose a restaurant.";
  }
  if (data.scheduled_at === "") {
    errors.scheduled_at = "Enter a valid date and time.";
  } else if (new Date(data.scheduled_at) <= new Date()) {
    errors.scheduled_at = "The date and time must be in the future.";
  }
  return errors;
}

async function saveSchedule(event) {
  event.preventDefault();
  clearErrors();

  const data = {
    title: form.elements.title.value.trim(),
    audit_type: form.elements.audit_type.value,
    restaurant_id: form.elements.restaurant_id.value,
    scheduled_at: form.elements.scheduled_at.value,
    notes: form.elements.notes.value.trim(),
  };

  const errors = checkInBrowser(data);
  if (Object.keys(errors).length > 0) {
    showErrors(errors);
    showMessage(formMessage, "error", "Please check the highlighted fields.");
    return;
  }

  // Disabled while saving, so a double click creates only one schedule.
  saveButton.disabled = true;

  try {
    if (auditId) {
      await apiRequest(`/audits?id=${encodeURIComponent(auditId)}`, { method: "PUT", body: data });
      window.location.href = "auditor-schedules.html?saved=updated";
    } else {
      await apiRequest("/audits", { method: "POST", body: data });
      window.location.href = "auditor-schedules.html?saved=created";
    }
  } catch (error) {
    showErrors(error.errors);
    showMessage(formMessage, "error", error.message);
    saveButton.disabled = false;
  }
}

async function start() {
  await requireRole("Auditor");

  if (auditId) {
    document.title = "Edit Audit Schedule | Auditor | QuickBite";
    document.getElementById("formHeading").textContent = "Edit schedule information";
  }

  try {
    await loadRestaurants();
    const canEdit = auditId ? await loadAuditToEdit() : true;
    if (canEdit) {
      formFields.disabled = false;
    }
  } catch (error) {
    showMessage(formMessage, "error", error.message);
  }
}

form.addEventListener("submit", saveSchedule);
start();
