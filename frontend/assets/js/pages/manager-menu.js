/*
 * RM-03 Menu Management (QB-DEV-014, SRS FR-11, FR-12, FR-17).
 *
 * Lists the manager's own menu items with Edit and Enable/Disable.
 * Disabling stops new reservations only; carts that already reserved the item
 * stay valid (qbCanReserveItem in features/restaurant/restaurant-store.js).
 * Quantity is maintained separately on RM-05 Inventory (QB-DEV-015).
 * Sidebar navigation is built by assets/js/core/navigation.js.
 */
var pageMain = document.getElementById("pageMain");
var menuRows = document.getElementById("menuRows");
var menuTable = document.getElementById("menuTable");
var emptyMenu = document.getElementById("emptyMenu");
var messageBox = document.getElementById("messageBox");

var restaurant = qbGetCurrentManagerRestaurant();

function showMessage(text, type) {
  messageBox.textContent = text;
  messageBox.className = "message-box " + type;
}

function buildThumb(item) {
  var thumb = qbMakeElement("span", "item-thumb");
  if (item.image) {
    var img = document.createElement("img");
    img.src = item.image;
    img.alt = "";
    thumb.appendChild(img);
  } else {
    thumb.textContent = "No image";
  }
  return thumb;
}

function buildRow(item) {
  var row = qbMakeElement("div", "table-row menu-grid");

  var itemCell = qbMakeElement("div", "item-cell");
  itemCell.appendChild(buildThumb(item));
  var text = qbMakeElement("div", "item-text");
  text.appendChild(qbMakeElement("span", "cell-strong", item.name));
  text.appendChild(qbMakeElement("span", "item-desc", item.description || "No description"));
  itemCell.appendChild(text);
  row.appendChild(itemCell);

  row.appendChild(qbMakeElement("span", "cell-muted", item.category));
  row.appendChild(qbMakeElement("span", "cell-muted", qbMoney(item.price)));

  var statusCell = document.createElement("span");
  statusCell.appendChild(qbMakeElement("span", item.enabled ? "chip chip-green" : "chip chip-grey",
    item.enabled ? "Enabled" : "Disabled"));
  row.appendChild(statusCell);

  var actions = qbMakeElement("div", "cell-actions");
  var editLink = qbMakeElement("a", "btn-secondary btn-small", "Edit");
  editLink.href = "manager-menu-item.html?id=" + encodeURIComponent(item.id);
  actions.appendChild(editLink);

  var toggle = qbMakeElement("button", "btn-secondary btn-small", item.enabled ? "Disable" : "Enable");
  toggle.type = "button";
  toggle.addEventListener("click", function () {
    toggleItem(item.id);
  });
  actions.appendChild(toggle);
  row.appendChild(actions);

  return row;
}

function showMenu() {
  menuRows.innerHTML = "";

  if (restaurant.menu.length === 0) {
    menuTable.classList.add("hidden");
    emptyMenu.classList.remove("hidden");
    return;
  }

  menuTable.classList.remove("hidden");
  emptyMenu.classList.add("hidden");
  for (var i = 0; i < restaurant.menu.length; i++) {
    menuRows.appendChild(buildRow(restaurant.menu[i]));
  }
}

function toggleItem(itemId) {
  var latest = qbGetCurrentManagerRestaurant();
  var item = qbFindMenuItem(latest, itemId);
  if (!item) {
    return;
  }

  item.enabled = !item.enabled;
  qbSaveRestaurant(latest);
  restaurant = latest;
  showMenu();

  if (item.enabled) {
    showMessage(item.name + " is enabled and can receive new reservations.", "message-success");
  } else {
    var reserved = qbReservedQuantity(latest, item.name);
    showMessage(item.name + " is disabled and cannot receive new reservations." +
      (reserved > 0 ? " " + reserved + " already reserved in a cart will stay valid until it expires or checks out." : ""),
      "message-info");
  }
}

if (!restaurant) {
  qbShowNoRestaurantNotice(pageMain);
} else {
  // Message left by RM-04 after a successful save.
  var savedMessage = sessionStorage.getItem("quickbite_menuSaved");
  if (savedMessage) {
    sessionStorage.removeItem("quickbite_menuSaved");
    showMessage(savedMessage, "message-success");
  }
  showMenu();
}
