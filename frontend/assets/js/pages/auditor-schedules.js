// AUD-02 Audit schedules: list with filters, and delete with confirmation (FR-35, FR-37).
import { apiRequest } from "../core/api.js";
import { requireRole } from "../core/session.js";
import {
  createActionButton,
  createActionLink,
  createAuditRow,
  createElement,
  hideMessage,
  showMessage,
} from "../features/audits/audit-display.js";

const statusFilter = document.getElementById("statusFilter");
const restaurantFilter = document.getElementById("restaurantFilter");
const rows = document.getElementById("auditRows");
const listStatus = document.getElementById("listStatus");
const pageMessage = document.getElementById("pageMessage");
const deletePanel = document.getElementById("deletePanel");
const deleteQuestion = document.getElementById("deleteQuestion");
const confirmDeleteButton = document.getElementById("confirmDeleteButton");
const keepButton = document.getElementById("keepButton");

// The audit waiting for delete confirmation, or null.
let auditToDelete = null;

async function loadRestaurantFilter() {
  const result = await apiRequest("/audits/restaurants");
  for (const restaurant of result.data) {
    const option = createElement("option", null, restaurant.name);
    option.value = restaurant.restaurant_id;
    restaurantFilter.append(option);
  }
}

async function loadAudits() {
  const params = new URLSearchParams();
  if (statusFilter.value) {
    params.set("status", statusFilter.value);
  }
  if (restaurantFilter.value) {
    params.set("restaurant_id", restaurantFilter.value);
  }

  listStatus.hidden = false;
  listStatus.textContent = "Loading audits…";

  try {
    const query = params.toString();
    const result = await apiRequest(`/audits${query ? `?${query}` : ""}`);
    showAudits(result.data);
  } catch (error) {
    rows.replaceChildren();
    listStatus.hidden = true;
    showMessage(pageMessage, "error", error.message);
  }
}

function showAudits(audits) {
  rows.replaceChildren();

  for (const audit of audits) {
    const { row, actions } = createAuditRow(audit);

    if (audit.audit_status === "Scheduled") {
      const deleteButton = createActionButton("Delete");
      deleteButton.addEventListener("click", () => askToDelete(audit));
      actions.append(
        createActionLink("Edit", `auditor-schedule-form.html?id=${audit.audit_id}`),
        // The details page with Record result is built in QB-DEV-041.
        createActionLink("Record result", `auditor-audit-details.html?id=${audit.audit_id}`),
        deleteButton
      );
    } else {
      // Completed and Cancelled audits are locked (BR-17): view only.
      actions.append(createActionLink("View", `auditor-audit-details.html?id=${audit.audit_id}`));
    }

    rows.append(row);
  }

  const filtered = statusFilter.value || restaurantFilter.value;
  listStatus.textContent = filtered ? "No audits match these filters." : "No audit schedules yet. Choose New schedule to plan one.";
  listStatus.hidden = audits.length > 0;
}

function askToDelete(audit) {
  auditToDelete = audit;
  deleteQuestion.textContent = `Delete “${audit.title}” for ${audit.restaurant_name}?`;
  deletePanel.hidden = false;
  confirmDeleteButton.disabled = false;
  confirmDeleteButton.focus();
}

function closeDeletePanel() {
  auditToDelete = null;
  deletePanel.hidden = true;
}

async function deleteAudit() {
  if (!auditToDelete) {
    return;
  }

  // Disabled while the request runs, so a double click sends only one delete.
  confirmDeleteButton.disabled = true;
  const audit = auditToDelete;

  try {
    await apiRequest(`/audits?id=${audit.audit_id}`, { method: "DELETE" });
    closeDeletePanel();
    showMessage(pageMessage, "success", `“${audit.title}” was deleted.`);
  } catch (error) {
    closeDeletePanel();
    showMessage(pageMessage, "error", error.message);
  }

  await loadAudits();
}

function showSavedMessage() {
  const saved = new URLSearchParams(window.location.search).get("saved");
  if (saved === "created") {
    showMessage(pageMessage, "success", "The audit schedule was created.");
  } else if (saved === "updated") {
    showMessage(pageMessage, "success", "The audit schedule was updated.");
  }
}

statusFilter.addEventListener("change", () => {
  hideMessage(pageMessage);
  closeDeletePanel();
  loadAudits();
});
restaurantFilter.addEventListener("change", () => {
  hideMessage(pageMessage);
  closeDeletePanel();
  loadAudits();
});
confirmDeleteButton.addEventListener("click", deleteAudit);
keepButton.addEventListener("click", closeDeletePanel);

await requireRole("Auditor");
showSavedMessage();
try {
  await loadRestaurantFilter();
} catch (error) {
  showMessage(pageMessage, "error", error.message);
}
loadAudits();
