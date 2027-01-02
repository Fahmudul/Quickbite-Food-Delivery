// ADMIN-10 Delivery problem resolution, Administrator side (QB-DEV-033, FR-31, BR-19).
// An Open report is closed (the delivery continues) or its order is marked Failed.
import { apiRequest } from "../core/api.js";
import { requireRole } from "../core/session.js";

const pageMessage = document.getElementById("pageMessage");
const issueRows = document.getElementById("issueRows");
const openCount = document.getElementById("openCount");
const card = document.getElementById("resolutionCard");
const statusBadge = document.getElementById("reportStatus");
const form = document.getElementById("resolutionForm");
const outcomeInput = document.getElementById("resolutionOutcome");
const failedOption = document.getElementById("failedOption");
const notesInput = document.getElementById("resolutionReason");
const outcomeError = document.getElementById("outcomeError");
const notesError = document.getElementById("reasonError");
const failNotice = document.getElementById("paymentNotice");
const formError = document.getElementById("formError");
const resolveButton = document.getElementById("resolveProblemButton");
const completedPanel = document.getElementById("resolutionComplete");

// The report shown in the card, or null while none is open.
let issue = null;

function setText(id, text) {
  document.getElementById(id).textContent = text;
}

function setBadge(badge, status) {
  badge.className = `report-status${status === "Resolved" ? " resolved" : ""}`;
  badge.textContent = status;
}

function makeCell(content) {
  const cell = document.createElement("td");
  cell.append(content);
  return cell;
}

function showTableNote(text) {
  const row = document.createElement("tr");
  const cell = makeCell(text);
  cell.colSpan = 5;
  row.append(cell);
  issueRows.replaceChildren(row);
}

function buildRow(item) {
  const badge = document.createElement("span");
  setBadge(badge, item.issue_status);

  const button = document.createElement("button");
  button.type = "button";
  button.className = "issue-action";
  button.textContent = item.issue_status === "Open" ? "Review" : "View";
  button.addEventListener("click", () => openIssue(item.issue_id));

  const row = document.createElement("tr");
  row.append(
    makeCell(`#${item.order_id}`),
    makeCell(item.issue_type),
    makeCell(item.rider_name),
    makeCell(badge),
    makeCell(button)
  );
  return row;
}

async function loadIssues() {
  const result = await apiRequest("/admin/delivery-issues");
  const open = result.data.filter((item) => item.issue_status === "Open").length;
  openCount.textContent = `${open} open`;

  if (result.data.length === 0) {
    showTableNote("No delivery problems have been reported.");
  } else {
    issueRows.replaceChildren(...result.data.map(buildRow));
  }
}

function clearErrors() {
  outcomeError.textContent = "";
  notesError.textContent = "";
  formError.textContent = "";
  for (const input of [outcomeInput, notesInput]) {
    input.classList.remove("invalid");
    input.removeAttribute("aria-invalid");
  }
}

function showFieldError(input, errorElement, message) {
  errorElement.textContent = message;
  input.classList.add("invalid");
  input.setAttribute("aria-invalid", "true");
  input.focus();
}

function showIssue() {
  const isOpen = issue.issue_status === "Open";

  setText("resolutionOrderTitle", `Order #${issue.order_id}`);
  setBadge(statusBadge, issue.issue_status);
  setText("riderName", issue.rider_name);
  setText("orderStatus", issue.order_status);
  setText("customerName", issue.customer_name);
  setText("paymentMethod", issue.payment_method);
  setText("restaurantName", issue.restaurant_name);
  setText("paymentStatus", issue.payment_status);
  setText("reportedIssueType", issue.issue_type);
  setText("reportedIssueDetails", issue.description);

  form.hidden = !isOpen;
  failedOption.disabled = issue.order_status !== "Picked Up";
  completedPanel.hidden = isOpen;
  if (!isOpen) {
    setText(
      "resolutionResultText",
      `"${issue.resolution_notes}" (reviewed by ${issue.reviewed_by_name} on ${issue.reviewed_at})`
    );
  }
  card.hidden = false;
}

async function loadIssue(issueId) {
  const result = await apiRequest(`/admin/delivery-issues?id=${issueId}`);
  issue = result.data;
  showIssue();
}

async function openIssue(issueId) {
  pageMessage.textContent = "";
  form.reset();
  failNotice.hidden = true;
  clearErrors();

  try {
    await loadIssue(issueId);
    card.scrollIntoView({ behavior: "smooth", block: "start" });
  } catch (error) {
    card.hidden = true;
    pageMessage.textContent = error.message;
  }
}

// A quick check to help the user. PHP checks the same rules again, and only PHP decides.
function checkNotes(notes) {
  if (notes === "") {
    return "Please enter the resolution note.";
  }
  if (notes.length < 10) {
    return "Please enter at least 10 characters.";
  }
  if (notes.length > 500) {
    return "The resolution note cannot exceed 500 characters.";
  }
  return "";
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearErrors();

  const action = outcomeInput.value;
  const notes = notesInput.value.trim();

  if (action === "") {
    showFieldError(outcomeInput, outcomeError, "Please select an outcome.");
    return;
  }
  const notesProblem = checkNotes(notes);
  if (notesProblem !== "") {
    showFieldError(notesInput, notesError, notesProblem);
    return;
  }

  const question = action === "fail"
    ? `Mark order #${issue.order_id} as Failed? This cannot be undone.`
    : "Close this report and let the delivery continue?";
  if (!window.confirm(question)) {
    return;
  }

  // Disabled until PHP answers, so a double click cannot send the form twice.
  resolveButton.disabled = true;

  try {
    await apiRequest(`/admin/delivery-issues/${action}?id=${issue.issue_id}`, {
      method: "POST",
      body: { resolution_notes: notes },
    });
    await Promise.all([loadIssue(issue.issue_id), loadIssues()]);
  } catch (error) {
    if (error.errors && error.errors.resolution_notes) {
      showFieldError(notesInput, notesError, error.errors.resolution_notes);
    } else {
      await showChangedIssue(error.message);
    }
  } finally {
    resolveButton.disabled = false;
  }
});

// The request was refused, so the report or order may have just changed: load both again.
async function showChangedIssue(message) {
  try {
    await Promise.all([loadIssue(issue.issue_id), loadIssues()]);
  } catch {
    // The rider deleted the report, or the server is unreachable.
    card.hidden = true;
  }

  if (card.hidden || form.hidden) {
    pageMessage.textContent = message;
  } else {
    formError.textContent = message;
  }
}

outcomeInput.addEventListener("change", () => {
  clearErrors();
  failNotice.hidden = outcomeInput.value !== "fail";
});
notesInput.addEventListener("input", clearErrors);

async function start() {
  showTableNote("Loading reports…");

  try {
    await requireRole("Administrator");
    await loadIssues();
  } catch (error) {
    issueRows.replaceChildren();
    pageMessage.textContent = error.message;
  }
}

start();
