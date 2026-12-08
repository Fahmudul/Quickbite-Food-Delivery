/*
 * RM-05 Inventory Management (QB-DEV-015, SRS FR-11, FR-12, NFR-03).
 *
 * - The manager updates quantities only for their own items.
 * - Quantity in stock includes units held by valid cart reservations, so it
 *   cannot go below the reserved amount (existing reservations stay valid).
 * - No unreserved quantity makes the item Unavailable for new reservations.
 * - Customers see only Available / Unavailable (FR-12).
 *
 * The PHP API must validate quantities and update stock atomically (NFR-03).
 * Sidebar navigation is built by assets/js/core/navigation.js.
 */
var MAX_QUANTITY = 999;

var pageMain = document.getElementById("pageMain");
var inventoryRows = document.getElementById("inventoryRows");
var inventoryTable = document.getElementById("inventoryTable");
var emptyInventory = document.getElementById("emptyInventory");
var messageBox = document.getElementById("messageBox");

var restaurant = qbGetCurrentManagerRestaurant();

function showMessage(text, type) {
  messageBox.textContent = text;
  messageBox.className = "message-box " + type;
}

function customerStatus(item) {
  if (!item.enabled) {
    return { text: "Unavailable (disabled)", className: "chip chip-grey" };
  }
  if (qbUnreservedQuantity(restaurant, item) <= 0) {
    return { text: "Unavailable", className: "chip chip-red" };
  }
  return { text: "Available", className: "chip chip-green" };
}

function buildRow(item) {
  var row = qbMakeElement("div", "table-row inventory-grid");

  var nameCell = qbMakeElement("span", "cell-strong item-name", item.name);
  nameCell.appendChild(qbMakeElement("small", "", item.category));
  row.appendChild(nameCell);

  var reserved = qbReservedQuantity(restaurant, item.name);
  row.appendChild(qbMakeElement("span", "cell-muted", reserved > 0 ? reserved + " reserved" : "None"));

  var status = customerStatus(item);
  var statusCell = document.createElement("span");
  statusCell.appendChild(qbMakeElement("span", status.className, status.text));
  row.appendChild(statusCell);

  var qtyField = qbMakeElement("div", "qty-field");
  var input = document.createElement("input");
  input.type = "number";
  input.className = "qty-input";
  input.min = "0";
  input.max = String(MAX_QUANTITY);
  input.step = "1";
  input.value = item.quantity;
  input.setAttribute("aria-label", "Quantity in stock for " + item.name);
  var error = qbMakeElement("p", "error-text", "");
  qtyField.appendChild(input);
  qtyField.appendChild(error);
  row.appendChild(qtyField);

  var saveBtn = qbMakeElement("button", "btn-secondary btn-small", "Save");
  saveBtn.type = "button";
  saveBtn.addEventListener("click", function () {
    saveQuantity(item.id, input, error);
  });
  input.addEventListener("keydown", function (event) {
    if (event.key === "Enter") {
      saveQuantity(item.id, input, error);
    }
  });
  input.addEventListener("input", function () {
    error.textContent = "";
    input.classList.remove("field-error");
  });
  row.appendChild(saveBtn);

  return row;
}

function showInventory() {
  inventoryRows.innerHTML = "";

  if (restaurant.menu.length === 0) {
    inventoryTable.classList.add("hidden");
    emptyInventory.classList.remove("hidden");
    return;
  }

  inventoryTable.classList.remove("hidden");
  emptyInventory.classList.add("hidden");
  for (var i = 0; i < restaurant.menu.length; i++) {
    inventoryRows.appendChild(buildRow(restaurant.menu[i]));
  }
}

function saveQuantity(itemId, input, error) {
  var text = input.value.trim();

  function fail(message) {
    error.textContent = message;
    input.classList.add("field-error");
    input.focus();
  }

  if (!/^\d+$/.test(text)) {
    fail("Enter a whole number from 0 to " + MAX_QUANTITY + ".");
    return;
  }

  var quantity = Number(text);
  if (quantity > MAX_QUANTITY) {
    fail("Quantity cannot be more than " + MAX_QUANTITY + ".");
    return;
  }

  // Re-read so the reserved amount is current.
  var latest = qbGetCurrentManagerRestaurant();
  var item = qbFindMenuItem(latest, itemId);
  if (!item) {
    fail("This item no longer exists.");
    return;
  }

  var reserved = qbReservedQuantity(latest, item.name);
  if (quantity < reserved) {
    fail(reserved + " are reserved in customers' carts. Quantity cannot be lower than that.");
    return;
  }

  item.quantity = quantity;
  qbSaveRestaurant(latest);
  restaurant = latest;
  showInventory();

  var unreserved = quantity - reserved;
  showMessage(item.name + " quantity saved as " + quantity + "." +
    (unreserved === 0 ? " It now shows as Unavailable for new reservations." : ""),
    unreserved === 0 ? "message-info" : "message-success");
}

if (!restaurant) {
  qbShowNoRestaurantNotice(pageMain);
} else {
  showInventory();
}
