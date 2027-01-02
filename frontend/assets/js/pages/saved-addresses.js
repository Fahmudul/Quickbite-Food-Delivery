// CUST-05 Saved Addresses (QB-DEV-017, FR-07).
// The browser checks only help the user: PHP checks every rule again.
import { apiRequest } from "../core/api.js";
import { requireRole } from "../core/session.js";

const FIELDS = ["label", "zone_id", "address_line", "recipient_name", "phone", "notes"];

const addressList = document.getElementById("addressList");
const listMessage = document.getElementById("listMessage");
const form = document.getElementById("addressForm");
const formFields = document.getElementById("formFields");
const formTitle = document.getElementById("formTitle");
const formMessage = document.getElementById("formMessage");
const zoneSelect = document.getElementById("zone_id");
const saveButton = document.getElementById("saveButton");
const cancelButton = document.getElementById("cancelButton");

// The address being edited, or null when adding a new one.
let editing = null;

function createElement(tag, className, text) {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
}

function createButton(text, className, onClick) {
  const button = createElement("button", className, text);
  button.type = "button";
  button.addEventListener("click", () => onClick(button));
  return button;
}

function buildCard(address) {
  const card = createElement("article", "address-card", "");
  card.append(
    createElement("h2", "address-label", address.label),
    createElement("p", "address-text", `${address.address_line}, ${address.zone_name}`),
  );

  const receiver = [address.recipient_name, address.phone].filter(Boolean).join(", ");
  if (receiver) {
    card.append(createElement("p", "address-detail", `Receiver: ${receiver}`));
  }
  if (address.notes) {
    card.append(createElement("p", "address-detail", `Note: ${address.notes}`));
  }
  if (!address.zone_is_active) {
    card.append(createElement("p", "address-warning", "We no longer deliver to this zone. Edit the address to choose another one."));
  }

  if (address.is_default) {
    card.append(createElement("p", "address-default", "Default address"));
  } else if (address.zone_is_active) {
    card.append(createButton("Set as default", "address-set-default", (button) => setDefault(address, button)));
  }

  const actions = createElement("div", "address-actions", "");
  actions.append(
    createButton("Edit", "address-action", () => startEditing(address)),
    createButton("Delete", "address-action", (button) => deleteAddress(address, button)),
  );
  card.append(actions);

  return card;
}

async function loadAddresses() {
  const result = await apiRequest("/addresses");
  addressList.replaceChildren(...result.data.map(buildCard));
  listMessage.textContent = result.data.length === 0 ? "You have no saved addresses yet. Add your first one." : "";
}

// Active zones only: GET /api/zones (QB-DEV-008).
async function loadZones() {
  const result = await apiRequest("/zones");
  for (const zone of result.data) {
    const option = createElement("option", "", zone.zone_name);
    option.value = zone.zone_id;
    zoneSelect.append(option);
  }
}

function clearErrors() {
  for (const name of FIELDS) {
    document.getElementById(`${name}Error`).textContent = "";
  }
  formMessage.textContent = "";
}

function showErrors(errors) {
  for (const name of FIELDS) {
    document.getElementById(`${name}Error`).textContent = errors[name] || "";
  }
}

function resetForm() {
  editing = null;
  form.reset();
  clearErrors();
  formTitle.textContent = "Add address";
  saveButton.textContent = "Save Address";
  cancelButton.hidden = true;
}

function startEditing(address) {
  resetForm();
  editing = address;
  for (const name of FIELDS) {
    form.elements[name].value = address[name] ?? "";
  }
  // A zone that was switched off is not in the list, so the customer must choose again.
  if (!address.zone_is_active) {
    zoneSelect.value = "";
  }
  formTitle.textContent = "Edit address";
  saveButton.textContent = "Update Address";
  cancelButton.hidden = false;
  form.elements.label.focus();
}

// Quick checks before sending, with the same words PHP uses.
function checkInBrowser(data) {
  const errors = {};
  if (data.label === "") {
    errors.label = "Address label is required.";
  }
  if (data.zone_id === "") {
    errors.zone_id = "Choose a delivery zone.";
  }
  if (data.address_line === "") {
    errors.address_line = "Full address is required.";
  }
  if (data.phone !== "" && !/^01[0-9]{9}$/.test(data.phone)) {
    errors.phone = "Enter an 11-digit number starting with 01.";
  }
  return errors;
}

async function saveAddress(event) {
  event.preventDefault();
  clearErrors();

  const data = {};
  for (const name of FIELDS) {
    data[name] = form.elements[name].value.trim();
  }

  const errors = checkInBrowser(data);
  if (Object.keys(errors).length > 0) {
    showErrors(errors);
    return;
  }

  // Disabled while saving, so a double click saves only one address.
  formFields.disabled = true;

  try {
    if (editing) {
      await apiRequest(`/addresses?id=${editing.address_id}`, { method: "PUT", body: data });
    } else {
      await apiRequest("/addresses", { method: "POST", body: data });
    }
    resetForm();
    await refreshList();
  } catch (error) {
    showErrors(error.errors);
    formMessage.textContent = error.message;
  } finally {
    formFields.disabled = false;
  }
}

async function setDefault(address, button) {
  button.disabled = true;
  try {
    await apiRequest(`/addresses?id=${address.address_id}`, { method: "PUT", body: { ...address, is_default: true } });
    await refreshList();
  } catch (error) {
    listMessage.textContent = error.message;
    button.disabled = false;
  }
}

async function deleteAddress(address, button) {
  if (!confirm(`Delete the address "${address.label}"?`)) {
    return;
  }

  button.disabled = true;
  try {
    await apiRequest(`/addresses?id=${address.address_id}`, { method: "DELETE" });
    if (editing && editing.address_id === address.address_id) {
      resetForm();
    }
    await refreshList();
  } catch (error) {
    listMessage.textContent = error.message;
    button.disabled = false;
  }
}

// Shows its own error, so a saved change is never reported as failed.
async function refreshList() {
  try {
    await loadAddresses();
  } catch (error) {
    listMessage.textContent = error.message;
  }
}

async function start() {
  await requireRole("Customer");
  await refreshList();

  try {
    await loadZones();
    formFields.disabled = false;
  } catch {
    formMessage.textContent = "Delivery zones could not be loaded, so addresses cannot be added or edited right now.";
  }
}

form.addEventListener("submit", saveAddress);
cancelButton.addEventListener("click", resetForm);
start().catch((error) => {
  listMessage.textContent = error.message;
});
