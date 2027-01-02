// ADMIN-06 Delivery zone management (QB-DEV-008, FR-05).
// Zones are read from and saved to PHP: GET, POST and PUT /api/zones.
import { apiRequest } from "../core/api.js";
import { requireRole } from "../core/session.js";

const tableBody = document.getElementById("zoneTableBody");
const zoneCount = document.getElementById("zoneCount");
const pageMessage = document.getElementById("pageMessage");
const addZoneButton = document.getElementById("addZoneButton");
const zoneFormSection = document.getElementById("zoneFormSection");
const zoneForm = document.getElementById("zoneForm");
const zoneNameInput = document.getElementById("zoneName");
const zoneNameError = document.getElementById("zoneNameError");
const formMessage = document.getElementById("formMessage");
const formHeading = document.getElementById("formHeading");
const formDescription = document.getElementById("formDescription");
const saveZoneButton = document.getElementById("saveZoneButton");
const cancelEditButton = document.getElementById("cancelEditButton");

// The ID of the zone being edited, or null when adding a new one.
let editingZoneId = null;

function makeCell(className, value) {
  const cell = document.createElement("td");
  cell.className = className;
  cell.textContent = value;
  return cell;
}

function makeButton(label, extraClass, onClick) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = `dz-small-button ${extraClass}`.trim();
  button.textContent = label;
  button.addEventListener("click", () => onClick(button));
  return button;
}

// One full-width table row, used while loading and when there is nothing to show.
function showTableNote(text) {
  const row = document.createElement("tr");
  const cell = makeCell("dz-availability", text);
  cell.colSpan = 4;
  row.append(cell);
  tableBody.replaceChildren(row);
}

function buildRow(zone) {
  const statusBadge = document.createElement("span");
  statusBadge.className = `dz-status ${zone.is_active ? "dz-status-active" : "dz-status-inactive"}`;
  statusBadge.textContent = zone.is_active ? "Active" : "Inactive";
  const statusCell = document.createElement("td");
  statusCell.append(statusBadge);

  const actions = document.createElement("div");
  actions.className = "dz-actions";
  actions.append(
    makeButton("Edit", "", () => startEditing(zone)),
    makeButton(
      zone.is_active ? "Deactivate" : "Activate",
      zone.is_active ? "dz-disable-button" : "dz-enable-button",
      (button) => toggleZone(zone, button)
    )
  );
  const actionCell = document.createElement("td");
  actionCell.className = "dz-action-cell";
  actionCell.append(actions);

  const row = document.createElement("tr");
  row.append(
    makeCell("dz-zone-name", zone.zone_name),
    statusCell,
    makeCell("dz-availability", zone.is_active ? "Available for new selections" : "Not available for new selections"),
    actionCell
  );
  return row;
}

function showPageError(message) {
  pageMessage.textContent = message;
  pageMessage.hidden = message === "";
}

async function loadZones() {
  const result = await apiRequest("/zones");
  const zones = result.data;

  zoneCount.textContent = zones.length + (zones.length === 1 ? " zone" : " zones");

  if (zones.length === 0) {
    showTableNote("No delivery zones yet. Add the first one below.");
  } else {
    tableBody.replaceChildren(...zones.map(buildRow));
  }
}

// Switch a zone on or off. PHP saves it, then the list is loaded again.
async function toggleZone(zone, button) {
  button.disabled = true;
  showPageError("");

  try {
    await apiRequest(`/zones?id=${zone.zone_id}`, { method: "PUT", body: { is_active: !zone.is_active } });
    await loadZones();
  } catch (error) {
    showPageError(error.message);
    button.disabled = false;
  }
}

function clearNameError() {
  zoneNameError.textContent = "";
  zoneNameInput.classList.remove("dz-invalid");
  zoneNameInput.removeAttribute("aria-invalid");
}

function showNameError(message) {
  zoneNameError.textContent = message;
  zoneNameInput.classList.add("dz-invalid");
  zoneNameInput.setAttribute("aria-invalid", "true");
  zoneNameInput.focus();
}

function resetForm() {
  editingZoneId = null;
  zoneForm.reset();
  clearNameError();
  formMessage.textContent = "";
  formHeading.textContent = "Add a Delivery Zone";
  formDescription.textContent = "Enter the name of the delivery area.";
  saveZoneButton.textContent = "Save Zone";
  cancelEditButton.hidden = true;
}

function goToForm() {
  zoneFormSection.scrollIntoView({ behavior: "smooth", block: "center" });
  zoneNameInput.focus({ preventScroll: true });
}

function startEditing(zone) {
  resetForm();
  editingZoneId = zone.zone_id;
  zoneNameInput.value = zone.zone_name;
  formHeading.textContent = "Edit Delivery Zone";
  formDescription.textContent = "Update the name of this delivery area.";
  saveZoneButton.textContent = "Update Zone";
  cancelEditButton.hidden = false;
  goToForm();
}

// A quick check to help the user. PHP checks the same rules again, and only PHP decides.
function checkZoneName(name) {
  if (name === "") {
    return "Please enter a zone name.";
  }
  if (!/^[A-Za-z0-9][A-Za-z0-9 '-]*$/.test(name)) {
    return "Use letters, numbers, spaces, hyphens or apostrophes only.";
  }
  if (name.length < 2) {
    return "Zone name must contain at least 2 characters.";
  }
  if (name.length > 40) {
    return "Zone name cannot be longer than 40 characters.";
  }
  return "";
}

zoneForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearNameError();
  formMessage.textContent = "";
  showPageError("");

  const zoneName = zoneNameInput.value.trim().replace(/\s+/g, " ");
  const nameError = checkZoneName(zoneName);
  if (nameError !== "") {
    showNameError(nameError);
    return;
  }

  const isNew = editingZoneId === null;
  // Disabled until PHP answers, so a double click cannot send the form twice.
  saveZoneButton.disabled = true;

  try {
    await apiRequest(isNew ? "/zones" : `/zones?id=${editingZoneId}`, {
      method: isNew ? "POST" : "PUT",
      body: { zone_name: zoneName },
    });
    resetForm();
    formMessage.textContent = isNew ? "Delivery zone added successfully." : "Delivery zone updated successfully.";
    await loadZones();
  } catch (error) {
    if (error.errors && error.errors.zone_name) {
      showNameError(error.errors.zone_name);
    } else {
      showPageError(error.message);
      pageMessage.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  } finally {
    saveZoneButton.disabled = false;
  }
});

zoneNameInput.addEventListener("input", clearNameError);
cancelEditButton.addEventListener("click", resetForm);
addZoneButton.addEventListener("click", () => {
  resetForm();
  goToForm();
});

async function start() {
  showTableNote("Loading delivery zones…");

  try {
    await requireRole("Administrator");
    await loadZones();
  } catch (error) {
    tableBody.replaceChildren();
    showPageError(error.message);
  }
}

start();
