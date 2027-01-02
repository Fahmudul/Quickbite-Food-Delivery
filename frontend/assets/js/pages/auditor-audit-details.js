// AUD-04 Audit details & result (QB-DEV-041, FR-38, BR-17, BR-18).
// Shows one audit. While it is Scheduled, the auditor can record a result or
// cancel it. After that the page is read-only. PHP checks every rule again.
import { apiRequest } from "../core/api.js";
import { requireRole } from "../core/session.js";
import {
  formatDateTime,
  createChip,
  createElement,
  showMessage,
  hideMessage,
} from "../features/audits/audit-display.js";

const RESULTS = ["Pass", "Needs Improvement", "Fail"];

const pageMessage = document.getElementById("pageMessage");
const detailsLayout = document.getElementById("detailsLayout");
const resultForm = document.getElementById("resultForm");
const resultButton = document.getElementById("resultButton");
const cancelCard = document.getElementById("cancelCard");
const cancelForm = document.getElementById("cancelForm");
const cancelButton = document.getElementById("cancelButton");
const closedDetails = document.getElementById("closedDetails");

const auditId = new URLSearchParams(window.location.search).get("id");

function setText(id, text) {
  document.getElementById(id).textContent = text;
}

// A read-only box with a label and a value, like the Figma fields.
function createReadOnlyField(label, valueNode) {
  const field = createElement("div", "field");
  const value = createElement("div", "field-value");
  value.append(valueNode);
  field.append(createElement("span", "field-label", label), value);
  return field;
}

function showFieldErrors(fieldNames, errors) {
  for (const name of fieldNames) {
    setText(`${name}Error`, (errors && errors[name]) || "");
  }
}

function render(audit) {
  setText("auditTitle", audit.title);
  document.getElementById("auditStatus").replaceChildren(createChip(audit.audit_status));
  setText("restaurantName", audit.restaurant_name);
  setText("auditType", audit.audit_type);
  setText("scheduledAt", formatDateTime(audit.scheduled_at));
  setText("auditNotes", audit.notes || "No notes");

  const isScheduled = audit.audit_status === "Scheduled";
  resultForm.hidden = !isScheduled;
  cancelCard.hidden = !isScheduled;
  closedDetails.hidden = isScheduled;

  const closedFields = document.getElementById("closedFields");
  closedFields.replaceChildren();

  if (audit.audit_status === "Completed") {
    setText("closedHeading", "Result");
    closedFields.append(
      createReadOnlyField("Result", createChip(audit.audit_result)),
      createReadOnlyField("Completed at", document.createTextNode(formatDateTime(audit.completed_at))),
      createReadOnlyField("Remarks", document.createTextNode(audit.remarks))
    );
    closedFields.lastElementChild.classList.add("field-wide");
  } else if (audit.audit_status === "Cancelled") {
    setText("closedHeading", "Cancellation");
    closedFields.append(
      createReadOnlyField("Cancellation reason", document.createTextNode(audit.cancellation_reason))
    );
    closedFields.lastElementChild.classList.add("field-wide");
  }

  detailsLayout.hidden = false;
}

async function loadAudit() {
  try {
    const result = await apiRequest(`/audits?id=${encodeURIComponent(auditId)}`);
    render(result.data);
  } catch (error) {
    // 404: missing or another auditor's audit. 400: a bad id in the address.
    detailsLayout.hidden = true;
    showMessage(pageMessage, "error", error.message);
  }
}

// Sends one closing request (complete or cancel), then shows the locked audit.
async function closeAudit(path, body, button, fieldNames, successText) {
  hideMessage(pageMessage);
  showFieldErrors(fieldNames, null);
  // Both buttons are disabled while waiting, so a double click sends one request.
  resultButton.disabled = true;
  cancelButton.disabled = true;

  try {
    const result = await apiRequest(`${path}?id=${encodeURIComponent(auditId)}`, { method: "POST", body });
    render(result.data);
    showMessage(pageMessage, "success", successText);
  } catch (error) {
    showFieldErrors(fieldNames, error.errors);
    showMessage(pageMessage, "error", error.message);
    if (error.status === 409) {
      // Someone closed it in another tab: show what it is now.
      await loadAudit();
      showMessage(pageMessage, "error", error.message);
    }
  } finally {
    resultButton.disabled = false;
    cancelButton.disabled = false;
  }
}

resultForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const body = {
    audit_result: resultForm.elements.audit_result.value,
    remarks: resultForm.elements.remarks.value.trim(),
  };

  const errors = {};
  if (!RESULTS.includes(body.audit_result)) {
    errors.audit_result = "Choose a result.";
  }
  if (body.remarks === "") {
    errors.remarks = "Remarks are required.";
  }
  if (Object.keys(errors).length > 0) {
    showFieldErrors(["audit_result", "remarks"], errors);
    return;
  }

  closeAudit("/audits/complete", body, resultButton, ["audit_result", "remarks"], "The audit result was recorded.");
});

cancelForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const body = { cancellation_reason: cancelForm.elements.cancellation_reason.value.trim() };

  if (body.cancellation_reason === "") {
    showFieldErrors(["cancellation_reason"], { cancellation_reason: "A cancellation reason is required." });
    return;
  }

  closeAudit("/audits/cancel", body, cancelButton, ["cancellation_reason"], "The audit was cancelled.");
});

await requireRole("Auditor");

if (!auditId) {
  showMessage(pageMessage, "error", "No audit was chosen. Open an audit from Audit Schedules.");
} else {
  await loadAudit();
}
