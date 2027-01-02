// ADMIN-09 Order administration: one order, its rider (QB-DEV-030, FR-29)
// and its cancellation (QB-DEV-027, FR-24).
// Opened from ADMIN-08 as admin-order-administration.html?id=5.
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
const reasonInput = document.getElementById("cancellationReason");
const reasonError = document.getElementById("reasonError");
const cancelButton = document.getElementById("cancelAdminOrderButton");
const cancelNote = document.getElementById("adminFeedback");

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

// The note under the Cancel Order button: why it is off, or the saved reason.
function describeCancellation() {
  if (order.order_status === "Accepted") {
    return "Cancelling before preparation starts is not available yet.";
  }
  if (order.order_status === "Cancelled") {
    return order.cancellation_reason
      ? `This order was cancelled. Reason: ${order.cancellation_reason}`
      : "This order was cancelled.";
  }
  if (order.order_status === "Picked Up") {
    return "This order is already Picked Up. Use Delivery Problems instead.";
  }
  return canCancel() ? "" : `This order cannot be cancelled because it is ${order.order_status}.`;
}

function canCancel() {
  return order.order_status === "Preparing" || order.order_status === "Ready for Pickup";
}

function showCancellation() {
  reasonInput.disabled = !canCancel();
  cancelButton.disabled = !canCancel();
  cancelNote.textContent = describeCancellation();
}

async function loadOrder() {
  const result = await apiRequest(`/admin/orders?id=${encodeURIComponent(orderId)}`);
  order = result.data;
  showOrder();
  showCancellation();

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

function clearReasonError() {
  reasonError.textContent = "";
  reasonInput.classList.remove("invalid");
  reasonInput.removeAttribute("aria-invalid");
}

function showReasonError(message) {
  reasonError.textContent = message;
  reasonInput.classList.add("invalid");
  reasonInput.setAttribute("aria-invalid", "true");
}

cancelButton.addEventListener("click", async () => {
  clearReasonError();
  const reason = reasonInput.value.trim();

  if (reason === "") {
    showReasonError("Please enter the cancellation reason.");
    reasonInput.focus();
    return;
  }
  if (!window.confirm(`Cancel order #${order.order_id}? This cannot be undone.`)) {
    return;
  }

  // Off until PHP answers, so a double click sends one request.
  cancelButton.disabled = true;
  let errorMessage = "";

  try {
    await apiRequest("/orders/cancel", {
      method: "POST",
      body: { order_id: order.order_id, cancellation_reason: reason },
    });
    reasonInput.value = "";
  } catch (error) {
    errorMessage = (error.errors && error.errors.cancellation_reason) || error.message;
  }

  // Load again after a failure too: the order may have just been picked up.
  clearMessages();
  try {
    await loadOrder();
  } catch (error) {
    errorMessage = errorMessage || error.message;
    cancelButton.disabled = false;
  }

  if (errorMessage !== "") {
    showReasonError(errorMessage);
  }
});

reasonInput.addEventListener("input", clearReasonError);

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
