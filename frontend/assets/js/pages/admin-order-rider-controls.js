// Rider assignment parts shared by ADMIN-08 and ADMIN-09 (QB-DEV-030, FR-29, BR-12).
// PHP decides who can be assigned. This file only sends the request and shows the choices.
import { apiRequest } from "../core/api.js";

// The rider can be changed only while the order has one of these statuses.
export const BEFORE_PICKUP = ["Accepted", "Preparing", "Ready for Pickup"];

const STATUS_CLASSES = {
  Accepted: "status-accepted",
  Preparing: "status-preparing",
  "Ready for Pickup": "status-ready",
  "Picked Up": "status-picked-up",
  Delivered: "status-delivered",
};

export function statusClass(status) {
  return STATUS_CLASSES[status] || "status-cancelled";
}

function addOption(select, value, text, disabled = false) {
  const option = document.createElement("option");
  option.value = value;
  option.textContent = text;
  option.disabled = disabled;
  select.append(option);
}

// Fills the list with riders who are free now, and returns how many there are.
export async function loadRiderOptions(select) {
  const result = await apiRequest("/admin/available-riders");

  select.replaceChildren();
  addOption(select, "", "Choose an available rider");
  for (const rider of result.data) {
    addOption(select, rider.rider_id, `${rider.full_name} (${rider.vehicle_type})`);
  }
  if (result.data.length === 0) {
    addOption(select, "", "No eligible riders available", true);
  }

  return result.data.length;
}

// Assigns a rider, or changes the rider if the order already has one.
export function assignRider(orderId, riderId) {
  return apiRequest("/assignments", {
    method: "POST",
    body: { order_id: orderId, rider_id: Number(riderId) },
  });
}

export function unassignRider(assignmentId) {
  return apiRequest(`/assignments?id=${assignmentId}`, { method: "DELETE" });
}
