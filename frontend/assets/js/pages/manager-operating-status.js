/*
 * RM-06 Operating Status (QB-DEV-013, SRS FR-09, FR-17, BR-14).
 *
 * Exactly three statuses:
 *   accepting  Accepting Orders     normal ordering
 *   stopping   Stopping New Orders  blocks new reservations, valid reserved carts may still check out
 *   closed     Closed               blocks normal new checkout
 * Already accepted orders are never changed by a status change.
 *
 * The customer menu, cart and checkout pages read the saved status through
 * features/restaurant/restaurant-store.js. The PHP API must enforce it server-side.
 * Sidebar navigation is built by assets/js/core/navigation.js.
 */
var pageMain = document.getElementById("pageMain");
var statusForm = document.getElementById("statusForm");
var currentChip = document.getElementById("currentChip");
var statusError = document.getElementById("statusError");
var messageBox = document.getElementById("messageBox");

var restaurant = qbGetCurrentManagerRestaurant();

var resultMessages = {
  accepting: "Your restaurant is now accepting orders.",
  stopping: "New orders are stopped. Customers with a valid reserved cart can still check out.",
  closed: "Your restaurant is closed. Customers cannot start a normal new checkout."
};

function showCurrentStatus() {
  currentChip.textContent = QB_RESTAURANT_STATUS[restaurant.status];
  currentChip.className = qbStatusChipClass(restaurant.status);

  var radio = statusForm.querySelector('input[value="' + restaurant.status + '"]');
  if (radio) {
    radio.checked = true;
  }
}

function showMessage(text, type) {
  messageBox.textContent = text;
  messageBox.className = "message-box " + type;
}

if (!restaurant) {
  qbShowNoRestaurantNotice(pageMain);
} else {
  showCurrentStatus();

  statusForm.addEventListener("change", function () {
    statusError.textContent = "";
  });

  statusForm.addEventListener("submit", function (event) {
    event.preventDefault();
    statusError.textContent = "";

    var selected = statusForm.querySelector('input[name="status"]:checked');
    if (!selected || !QB_RESTAURANT_STATUS[selected.value]) {
      statusError.textContent = "Please choose one of the three statuses.";
      return;
    }

    var latest = qbGetCurrentManagerRestaurant();
    var newStatus = selected.value;

    if (newStatus === latest.status) {
      showMessage("Your restaurant is already set to " + QB_RESTAURANT_STATUS[newStatus] + ".", "message-info");
      return;
    }

    // A restaurant needs at least one active zone to accept new orders (QB-DEV-012).
    if (newStatus === "accepting" && qbRestaurantActiveZones(latest).length === 0) {
      statusError.textContent = "Choose at least one active delivery zone on Restaurant Profile before accepting orders.";
      return;
    }

    if (!confirm("Change status to " + QB_RESTAURANT_STATUS[newStatus] + "?")) {
      return;
    }

    latest.status = newStatus;
    qbSaveRestaurant(latest);
    restaurant = latest;

    showCurrentStatus();
    showMessage(resultMessages[newStatus] + " Orders already accepted continue as normal.", "message-success");
  });
}
