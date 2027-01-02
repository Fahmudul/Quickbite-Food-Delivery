// ADMIN-09 Order administration: one order and its rider (QB-DEV-030, FR-29).
// Opened from ADMIN-08 as admin-order-administration.html?id=5.
// The cancellation form stays switched off until QB-DEV-027 connects it to PHP.
import { apiRequest } from "../core/api.js";
import { requireRole } from "../core/session.js";
import {
  BEFORE_PICKUP,
  assignRider,
  loadRiderOptions,
  statusClass,
  unassignRider,
} from "./admin-order-rider-controls.js";

const pageMessage = document.getElementById("pageMessage");
const orderGrid = document.getElementById("orderGrid");
const statusBadge = document.getElementById("adminOrderStatus");
const riderForm = document.getElementById("adminRiderForm");
const riderSelect = document.getElementById("adminRiderSelect");
const riderError = document.getElementById("adminRiderError");
const feedback = document.getElementById("adminRiderFeedback");
const assignButton = document.getElementById("adminAssignButton");
const unassignButton = document.getElementById("adminUnassignButton");

const orderId = new URLSearchParams(window.location.search).get("id");
let order = null;

function setText(id, text) {
  document.getElementById(id).textContent = text;
}

function formatMoney(amount) {
  return `৳${Number(amount).toFixed(2).replace(/\.00$/, "")}`;
}

function showOrder() {
  setText("adminOrderTitle", `Order #${order.order_id}`);
  setText("adminCustomerName", order.customer_name);
  setText("adminRestaurantName", order.restaurant_name);
  setText("adminPaymentMethod", `${order.payment_method} (${order.payment_status})`);
  setText("adminOrderTotal", formatMoney(order.total_amount));
  setText("assignedRiderName", order.rider_name || "Not assigned");
  setText(
    "adminOrderItems",
    order.items.map((item) => `${item.item_name_snapshot} × ${item.quantity}`).join(", ") || "No items"
  );
  statusBadge.textContent = order.order_status;
  statusBadge.className = `admin-status ${statusClass(order.order_status)}`;
  orderGrid.hidden = false;
}

async function loadOrder() {
  const result = await apiRequest(`/admin/orders?id=${encodeURIComponent(orderId)}`);
  order = result.data;
  showOrder();

  const canChange = BEFORE_PICKUP.includes(order.order_status);
  assignButton.textContent = order.rider_id ? "Reassign Rider" : "Assign Rider";
  assignButton.disabled = true;
  riderSelect.disabled = !canChange;
  unassignButton.disabled = !canChange || order.rider_id === null;

  if (canChange) {
    const riderCount = await loadRiderOptions(riderSelect);
    assignButton.disabled = riderCount === 0;
  } else {
    feedback.textContent = `The rider cannot be changed because this order is ${order.order_status}.`;
  }
}

function clearMessages() {
  riderError.textContent = "";
  feedback.textContent = "";
  riderSelect.classList.remove("invalid");
  riderSelect.removeAttribute("aria-invalid");
}

function showRiderError(message) {
  riderError.textContent = message;
  riderSelect.classList.add("invalid");
  riderSelect.setAttribute("aria-invalid", "true");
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
    await loadOrder();
  } catch (error) {
    errorMessage = errorMessage || error.message;
  }

  if (errorMessage === "") {
    feedback.textContent = successMessage;
  } else {
    showRiderError(errorMessage);
  }
}

riderForm.addEventListener("submit", (event) => {
  event.preventDefault();
  clearMessages();

  if (riderSelect.value === "") {
    showRiderError("Please select an available rider.");
    riderSelect.focus();
    return;
  }

  const riderId = riderSelect.value;
  change(
    () => assignRider(order.order_id, riderId),
    order.rider_id ? "Rider assignment updated successfully." : "Rider assigned successfully."
  );
});

unassignButton.addEventListener("click", () => {
  change(() => unassignRider(order.assignment_id), "Rider unassigned successfully. The rider is now available.");
});

riderSelect.addEventListener("change", clearMessages);

async function start() {
  try {
    await requireRole("Administrator");
    if (!orderId) {
      pageMessage.textContent = "Choose an order from the Orders & Riders page first.";
      return;
    }
    await loadOrder();
  } catch (error) {
    pageMessage.textContent = error.message;
  }
}

start();
