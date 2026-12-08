/*
 * RM-08 Order Details & Preparation (QB-DEV-028, SRS FR-23, FR-27, BR-09, BR-10).
 *
 * Accepted -> Preparing -> Ready for Pickup, one step at a time, only for the
 * manager's own restaurant. Rules: features/orders/order-preparation.js.
 * Sidebar navigation is built by assets/js/core/navigation.js.
 */
var STEPS = ["accepted", "preparing", "ready"];

var pageMain = document.getElementById("pageMain");
var detailLayout = document.getElementById("detailLayout");
var notFound = document.getElementById("notFound");
var statusChip = document.getElementById("statusChip");
var prepSteps = document.getElementById("prepSteps");
var advanceBtn = document.getElementById("advanceBtn");
var stepNote = document.getElementById("stepNote");
var messageBox = document.getElementById("messageBox");

var restaurant = qbGetCurrentManagerRestaurant();
var orderId = new URLSearchParams(window.location.search).get("id");
var currentOrder = null;

var buttonLabels = {
  accepted: "Start preparing",
  preparing: "Mark ready for pickup"
};

var notes = {
  accepted: "Starting preparation stops the customer from cancelling this order.",
  preparing: "Mark the order ready once the food is packed for the rider.",
  ready: "Waiting for the assigned rider to confirm pickup.",
  pickedup: "The rider has picked up this order.",
  delivered: "This order has been delivered.",
  cancelled: "This order was cancelled. No preparation is needed."
};

function showMessage(text, type) {
  messageBox.textContent = text;
  messageBox.className = "message-box " + type;
}

function findOwnOrder() {
  var orders = qbOrdersForRestaurant(restaurant.name);
  if (!orderId) {
    // Opened from the screen list without an id: show the first current order.
    for (var i = 0; i < orders.length; i++) {
      if (QB_RESTAURANT_ACTIVE_STATUSES.indexOf(orders[i].status) !== -1) {
        orderId = orders[i].id;
        break;
      }
    }
  }
  for (var j = 0; j < orders.length; j++) {
    if (orders[j].id === orderId) {
      return orders[j];
    }
  }
  return null;
}

function showSteps(status) {
  var currentIndex = STEPS.indexOf(status);
  if (status === "pickedup" || status === "delivered") {
    currentIndex = STEPS.length;
  }
  prepSteps.classList.toggle("is-cancelled", status === "cancelled");

  var items = prepSteps.querySelectorAll("li");
  for (var i = 0; i < items.length; i++) {
    var stepIndex = STEPS.indexOf(items[i].getAttribute("data-step"));
    items[i].classList.toggle("is-done", status !== "cancelled" && stepIndex < currentIndex);
    items[i].classList.toggle("is-current", status !== "cancelled" && stepIndex === currentIndex);
  }
}

function showItems(order) {
  var box = document.getElementById("itemLines");
  box.innerHTML = "";

  if (order.lines && order.lines.length > 0) {
    order.lines.forEach(function (line) {
      var row = qbMakeElement("div", "item-line");
      row.appendChild(qbMakeElement("span", "", line.qty + " × " + line.name));
      row.appendChild(qbMakeElement("span", "cell-muted", qbMoney(line.price * line.qty)));
      box.appendChild(row);
    });
  } else {
    var row = qbMakeElement("div", "item-line");
    row.appendChild(qbMakeElement("span", "", order.items + (order.items === 1 ? " item" : " items")));
    row.appendChild(qbMakeElement("span", "cell-muted", "Item details not recorded for this sample order"));
    box.appendChild(row);
  }
}

function showOrder(order) {
  currentOrder = order;
  document.getElementById("orderTitle").textContent = "Order #" + order.id;
  document.title = "Order #" + order.id + " | Restaurant Manager | QuickBite";

  statusChip.textContent = qbOrderStatusLabel(order.status);
  statusChip.className = qbOrderChipClass(order.status);
  showSteps(order.status);
  showItems(order);

  document.getElementById("paymentMethod").textContent = order.payment;
  document.getElementById("orderTotal").textContent = qbMoney(order.total);
  document.getElementById("deliveryAddress").textContent = "Deliver to: " + order.address;

  if (buttonLabels[order.status]) {
    advanceBtn.textContent = buttonLabels[order.status];
    advanceBtn.classList.remove("hidden");
  } else {
    advanceBtn.classList.add("hidden");
  }
  stepNote.textContent = notes[order.status] || "";
}

advanceBtn.addEventListener("click", function () {
  if (!currentOrder) {
    return;
  }
  var result = qbAdvanceOrderPreparation(currentOrder.id, restaurant.name, currentOrder.status);
  showMessage(result.message, result.ok ? "message-success" : "message-error");
  if (result.order) {
    showOrder(result.order);
  }
});

if (!restaurant) {
  qbShowNoRestaurantNotice(pageMain);
} else {
  var order = findOwnOrder();
  if (!order) {
    detailLayout.classList.add("hidden");
    notFound.classList.remove("hidden");
  } else {
    showOrder(order);
  }
}
