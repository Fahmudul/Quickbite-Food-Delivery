// Sidebar navigation is built by assets/js/core/navigation.js (shared QB-DEV-007 layout).
var restaurantOpen = true;

var quickActions = [
  // Restaurant Manager screens from Yusha's tickets (QB-DEV-012, 014, 015, 028).
  { title: "Manage Menu", text: "Add or update food items and prices.", href: "manager-menu.html" }, // RM-03, QB-DEV-014
  { title: "Update Inventory", text: "Maintain available item quantities.", href: "manager-inventory.html" }, // RM-05, QB-DEV-015
  { title: "Current Orders", text: "Prepare accepted orders and mark them ready.", href: "manager-orders.html" }, // RM-07, QB-DEV-028
  { title: "Restaurant Profile", text: "Update restaurant details and delivery zones.", href: "manager-restaurant-profile.html" } // RM-02, QB-DEV-012
];

var quickActionsBox = document.getElementById("quickActions");
var statusChip = document.getElementById("statusChip");

function makeElement(tag, className, text) {
  var element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
}

function showStatus() {
  // Integration (QB-DEV-013): the three statuses saved on RM-06 Operating Status.
  if (managerRestaurant) {
    statusChip.textContent = QB_RESTAURANT_STATUS[managerRestaurant.status];
    statusChip.className = qbStatusChipClass(managerRestaurant.status);
    return;
  }

  if (restaurantOpen) {
    statusChip.textContent = "Accepting Orders";
    statusChip.className = "chip chip-green";
  } else {
    statusChip.textContent = "Closed";
    statusChip.className = "chip chip-red";
  }
}

function buildQuickActions() {
  for (var i = 0; i < quickActions.length; i++) {
    var card = document.createElement("div");
    card.className = "card action-card";

    card.appendChild(makeElement("h3", "", quickActions[i].title));
    card.appendChild(makeElement("p", "", quickActions[i].text));

    // Integration: screens that are not built yet show a disabled label instead of a dead link.
    if (quickActions[i].href) {
      var link = makeElement("a", "open-link", "Open \u2192");
      link.href = quickActions[i].href;
      card.appendChild(link);
    } else {
      card.appendChild(makeElement("span", "open-link is-disabled", "Not built yet"));
    }

    quickActionsBox.appendChild(card);
  }
}

// Integration (QB-DEV-009/012): show the logged-in manager's own restaurant.
// Only an approved manager has one (features/restaurant/restaurant-store.js).
var managerRestaurant = qbGetCurrentManagerRestaurant();

if (!managerRestaurant) {
  qbShowNoRestaurantNotice(document.querySelector(".main"));
} else {
  document.getElementById("restaurantTitle").textContent = managerRestaurant.name;
  showStatus();
  buildQuickActions();
}
