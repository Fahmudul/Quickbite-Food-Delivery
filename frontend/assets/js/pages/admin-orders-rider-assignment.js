// ADMIN-08 Orders and rider assignment (QB-DEV-030, FR-29).
import { apiRequest } from "../core/api.js";
import { requireRole } from "../core/session.js";
import {
  BEFORE_PICKUP,
  assignRider,
  loadRiderOptions,
  statusClass,
  unassignRider,
} from "./admin-order-rider-controls.js";

const tableBody = document.getElementById("assignmentTableBody");
const orderCount = document.getElementById("orderCount");
const pageMessage = document.getElementById("pageMessage");
const panel = document.getElementById("assignmentPanel");
const panelTitle = document.getElementById("assignmentPanelTitle");
const panelDescription = document.getElementById("assignmentPanelDescription");
const selectedOrderId = document.getElementById("selectedOrderId");
const selectedOrderStatus = document.getElementById("selectedOrderStatus");
const assignmentForm = document.getElementById("assignmentForm");
const riderSelect = document.getElementById("riderSelect");
const riderSelectError = document.getElementById("riderSelectError");
const feedback = document.getElementById("assignmentFeedback");
const assignButton = document.getElementById("assignRiderButton");
const unassignButton = document.getElementById("unassignRiderButton");
const closePanelButton = document.getElementById("closeAssignmentPanel");

let orders = [];
// The order shown in the panel, or null while the panel is closed.
let selectedOrder = null;

function makeCell(className, content) {
  const cell = document.createElement("td");
  cell.className = className;
  cell.append(content);
  return cell;
}

function showTableNote(text) {
  const row = document.createElement("tr");
  const cell = makeCell("rider-cell", text);
  cell.colSpan = 5;
  row.append(cell);
  tableBody.replaceChildren(row);
}

function buildRow(order) {
  const link = document.createElement("a");
  link.href = `admin-order-administration.html?id=${order.order_id}`;
  link.textContent = `#${order.order_id}`;

  const badge = document.createElement("span");
  badge.className = `assignment-status ${statusClass(order.order_status)}`;
  badge.textContent = order.order_status;

  const button = document.createElement("button");
  button.type = "button";
  button.className = "assignment-action";
  button.textContent = order.rider_id ? "Manage" : "Assign Rider";
  button.disabled = !BEFORE_PICKUP.includes(order.order_status);
  button.addEventListener("click", () => openPanel(order));

  const row = document.createElement("tr");
  row.append(
    makeCell("assignment-order-id", link),
    makeCell("", order.customer_name),
    makeCell("", badge),
    makeCell("rider-cell", order.rider_name || "Not assigned"),
    makeCell("", button)
  );
  return row;
}

async function loadOrders() {
  const result = await apiRequest("/admin/orders");
  orders = result.data;
  orderCount.textContent = orders.length + (orders.length === 1 ? " order" : " orders");

  if (orders.length === 0) {
    showTableNote("There are no active orders right now.");
  } else {
    tableBody.replaceChildren(...orders.map(buildRow));
  }
}

function clearMessages() {
  pageMessage.textContent = "";
  riderSelectError.textContent = "";
  feedback.textContent = "";
  riderSelect.classList.remove("invalid");
  riderSelect.removeAttribute("aria-invalid");
}

function showSelectError(message) {
  riderSelectError.textContent = message;
  riderSelect.classList.add("invalid");
  riderSelect.setAttribute("aria-invalid", "true");
}

function closePanel() {
  panel.hidden = true;
  selectedOrder = null;
}

// Shows selectedOrder in the panel, with the riders who are free now.
async function showPanel() {
  const assigned = selectedOrder.rider_id !== null;
  selectedOrderId.textContent = `#${selectedOrder.order_id}`;
  selectedOrderStatus.textContent = selectedOrder.order_status;
  panelTitle.textContent = assigned ? "Manage rider assignment" : "Assign a rider";
  panelDescription.textContent = assigned
    ? `${selectedOrder.rider_name} is assigned. Choose another available rider or remove the assignment.`
    : "Choose an approved rider who is online and available.";
  assignButton.textContent = assigned ? "Reassign Rider" : "Assign Rider";
  unassignButton.hidden = !assigned;
  panel.hidden = false;

  assignButton.disabled = true;
  unassignButton.disabled = false;
  const riderCount = await loadRiderOptions(riderSelect);
  assignButton.disabled = riderCount === 0;
}

async function openPanel(order) {
  clearMessages();
  selectedOrder = order;

  try {
    await showPanel();
    panel.scrollIntoView({ behavior: "smooth", block: "center" });
  } catch (error) {
    showSelectError(error.message);
  }
}

// Loads the list again and shows the newest version of the order in the panel.
async function refresh() {
  await loadOrders();
  selectedOrder = orders.find((order) => order.order_id === selectedOrder.order_id) || null;

  if (selectedOrder === null || !BEFORE_PICKUP.includes(selectedOrder.order_status)) {
    closePanel();
    return;
  }
  await showPanel();
}

// Runs one change. The buttons stay off until PHP answers, so a double click sends one request.
async function change(request, successMessage) {
  clearMessages();
  assignButton.disabled = true;
  unassignButton.disabled = true;
  let errorMessage = "";

  try {
    await request();
  } catch (error) {
    errorMessage = error.message;
  }

  // Load again after a failure too: the order or rider may have just changed.
  try {
    await refresh();
  } catch (error) {
    errorMessage = errorMessage || error.message;
    unassignButton.disabled = false;
  }

  if (errorMessage === "") {
    feedback.textContent = successMessage;
  } else if (panel.hidden) {
    pageMessage.textContent = errorMessage;
  } else {
    showSelectError(errorMessage);
  }
}

assignmentForm.addEventListener("submit", (event) => {
  event.preventDefault();
  clearMessages();

  if (riderSelect.value === "") {
    showSelectError("Please select an available rider.");
    riderSelect.focus();
    return;
  }

  const { order_id: orderId, rider_id: oldRiderId } = selectedOrder;
  const riderId = riderSelect.value;
  change(
    () => assignRider(orderId, riderId),
    oldRiderId ? "Rider assignment updated successfully." : "Rider assigned successfully."
  );
});

unassignButton.addEventListener("click", () => {
  const assignmentId = selectedOrder.assignment_id;
  change(() => unassignRider(assignmentId), "Rider has been unassigned. The rider is now available.");
});

riderSelect.addEventListener("change", clearMessages);
closePanelButton.addEventListener("click", closePanel);

async function start() {
  showTableNote("Loading orders…");

  try {
    await requireRole("Administrator");
    await loadOrders();
  } catch (error) {
    tableBody.replaceChildren();
    pageMessage.textContent = error.message;
  }
}

start();
