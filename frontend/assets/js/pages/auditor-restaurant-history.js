// AUD-05 Restaurant audit history (QB-DEV-042, FR-35, FR-39, BR-16).
// Read-only: approved restaurants with their last result and next audit, and
// the audits of one restaurant (chosen with ?restaurant_id=, or the first one).
import { apiRequest } from "../core/api.js";
import { requireRole } from "../core/session.js";
import {
  formatDateTime,
  createChip,
  createElement,
  createActionLink,
  showMessage,
} from "../features/audits/audit-display.js";

const pageMessage = document.getElementById("pageMessage");
const restaurantRows = document.getElementById("restaurantRows");
const restaurantStatus = document.getElementById("restaurantStatus");
const historySection = document.getElementById("historySection");
const historyRows = document.getElementById("historyRows");
const historyStatus = document.getElementById("historyStatus");

// A table cell with a chip, or grey text when there is nothing to show.
function chipOrText(word, emptyText) {
  const cell = createElement("div");
  cell.append(word ? createChip(word) : createElement("span", "cell-muted", emptyText));
  return cell;
}

function createRestaurantRow(restaurant) {
  const row = createElement("div", "table-row restaurant-grid");

  const nextCell = restaurant.next_audit_at
    ? createElement("div", "cell-date", formatDateTime(restaurant.next_audit_at))
    : createElement("div", "cell-muted", "Not scheduled");

  const actions = createElement("div", "cell-actions audit-actions");
  actions.append(createActionLink("View history", `?restaurant_id=${restaurant.restaurant_id}`));

  row.append(
    createElement("div", "cell-strong audit-title", restaurant.name),
    chipOrText(restaurant.last_result, "No audits yet"),
    nextCell,
    actions
  );
  return row;
}

function createHistoryRow(audit) {
  const row = createElement("div", "table-row history-grid");

  const auditCell = createElement("div");
  auditCell.append(
    createElement("div", "cell-strong audit-title", audit.title),
    createElement("div", "cell-muted audit-type", audit.audit_type)
  );

  // Remarks for a Completed audit, the reason for a Cancelled one, "—" otherwise.
  const note = audit.audit_status === "Completed" ? audit.remarks : audit.cancellation_reason;

  row.append(
    auditCell,
    createElement("div", "cell-date", formatDateTime(audit.scheduled_at)),
    chipOrText(audit.audit_status, "—"),
    chipOrText(audit.audit_result, "—"),
    createElement("div", "cell-muted history-note", note || "—")
  );
  return row;
}

async function loadHistory(restaurantId) {
  try {
    const result = await apiRequest(`/audits/history?restaurant_id=${encodeURIComponent(restaurantId)}`);
    const { restaurant, audits } = result.data;

    document.getElementById("historyHeading").textContent = `${restaurant.name} audits`;
    historyRows.replaceChildren(...audits.map(createHistoryRow));
    historyStatus.textContent = audits.length === 0 ? "No audits for this restaurant yet." : "";
    historyStatus.hidden = audits.length > 0;
    historySection.hidden = false;
  } catch (error) {
    // 404: not an approved restaurant. 400: a bad restaurant_id in the address.
    historySection.hidden = true;
    showMessage(pageMessage, "error", error.message);
  }
}

async function loadPage() {
  let restaurants;
  try {
    const result = await apiRequest("/audits/restaurants");
    restaurants = result.data;
  } catch (error) {
    restaurantStatus.hidden = true;
    showMessage(pageMessage, "error", error.message);
    return;
  }

  restaurantRows.replaceChildren(...restaurants.map(createRestaurantRow));
  restaurantStatus.textContent = restaurants.length === 0 ? "No approved restaurants yet." : "";
  restaurantStatus.hidden = restaurants.length > 0;

  const chosen = new URLSearchParams(window.location.search).get("restaurant_id");
  if (chosen !== null) {
    await loadHistory(chosen);
    historySection.scrollIntoView({ block: "start" });
  } else if (restaurants.length > 0) {
    await loadHistory(restaurants[0].restaurant_id);
  }
}

await requireRole("Auditor");
loadPage();
