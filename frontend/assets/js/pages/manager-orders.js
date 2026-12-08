/*
 * RM-07 Current Orders (QB-DEV-028, SRS FR-23, FR-27).
 *
 * Shows only this restaurant's Accepted, Preparing and Ready for Pickup orders,
 * with a one-step action for each (rules in features/orders/order-preparation.js).
 * Refreshes every 15 seconds so newly placed orders appear (plain JS polling).
 * Sidebar navigation is built by assets/js/core/navigation.js.
 */
var REFRESH_MS = 15000;

var pageMain = document.getElementById("pageMain");
var orderRows = document.getElementById("orderRows");
var ordersTable = document.getElementById("ordersTable");
var emptyOrders = document.getElementById("emptyOrders");
var messageBox = document.getElementById("messageBox");

var restaurant = qbGetCurrentManagerRestaurant();

var actionLabels = {
  accepted: "Start preparing",
  preparing: "Mark ready"
};

function showMessage(text, type) {
  messageBox.textContent = text;
  messageBox.className = "message-box " + type;
}

function itemsText(order) {
  if (order.lines && order.lines.length > 0) {
    return order.lines.map(function (line) {
      return line.qty + " × " + line.name;
    }).join(", ");
  }
  return order.items + (order.items === 1 ? " item" : " items");
}

function buildRow(order) {
  var row = qbMakeElement("div", "table-row orders-grid");

  var idCell = document.createElement("span");
  var idLink = qbMakeElement("a", "order-id", "#" + order.id);
  idLink.href = "manager-order-details.html?id=" + encodeURIComponent(order.id);
  idCell.appendChild(idLink);
  idCell.appendChild(qbMakeElement("span", "order-total", qbMoney(order.total)));
  row.appendChild(idCell);

  row.appendChild(qbMakeElement("span", "cell-muted", itemsText(order)));
  row.appendChild(qbMakeElement("span", "cell-muted", order.payment));

  var statusCell = document.createElement("span");
  statusCell.appendChild(qbMakeElement("span", qbOrderChipClass(order.status), qbOrderStatusLabel(order.status)));
  row.appendChild(statusCell);

  var actions = qbMakeElement("div", "cell-actions");
  if (actionLabels[order.status]) {
    var button = qbMakeElement("button", "btn-primary btn-small", actionLabels[order.status]);
    button.type = "button";
    button.addEventListener("click", function () {
      var result = qbAdvanceOrderPreparation(order.id, restaurant.name, order.status);
      showMessage(result.message, result.ok ? "message-success" : "message-error");
      showOrders();
    });
    actions.appendChild(button);
  } else {
    actions.appendChild(qbMakeElement("span", "card-note", "Waiting for rider pickup"));
  }
  var details = qbMakeElement("a", "btn-secondary btn-small", "Details");
  details.href = "manager-order-details.html?id=" + encodeURIComponent(order.id);
  actions.appendChild(details);
  row.appendChild(actions);

  return row;
}

function showOrders() {
  var orders = qbOrdersForRestaurant(restaurant.name);
  var current = orders.filter(function (order) {
    return QB_RESTAURANT_ACTIVE_STATUSES.indexOf(order.status) !== -1;
  });

  var counts = { accepted: 0, preparing: 0, ready: 0 };
  current.forEach(function (order) {
    counts[order.status] += 1;
  });
  document.getElementById("countAccepted").textContent = counts.accepted;
  document.getElementById("countPreparing").textContent = counts.preparing;
  document.getElementById("countReady").textContent = counts.ready;

  orderRows.innerHTML = "";
  if (current.length === 0) {
    ordersTable.classList.add("hidden");
    emptyOrders.classList.remove("hidden");
    return;
  }

  ordersTable.classList.remove("hidden");
  emptyOrders.classList.add("hidden");
  current.forEach(function (order) {
    orderRows.appendChild(buildRow(order));
  });
}

if (!restaurant) {
  qbShowNoRestaurantNotice(pageMain);
} else {
  showOrders();
  setInterval(showOrders, REFRESH_MS);
}
