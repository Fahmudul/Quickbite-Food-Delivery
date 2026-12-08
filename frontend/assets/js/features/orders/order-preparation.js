/*
 * Restaurant preparation workflow (QB-DEV-028, SRS FR-23, FR-27, BR-09, BR-10).
 *
 * Used by RM-07 Current Orders and RM-08 Order Details & Preparation.
 * Orders are accepted automatically at checkout (no restaurant Accept/Reject).
 * The owning restaurant may only move:
 *     accepted  -> preparing  -> ready (Ready for Pickup)
 * Skipped, backward or repeated steps are rejected. Starting preparation ends
 * normal customer cancellation (canCustomerCancel in order-cancellation.js).
 *
 * Orders live in localStorage "quickbite_orders" (same shape as QB-DEV-026).
 * The PHP API must apply these transitions in a transaction so they cannot
 * race with a cancellation (QB-DEV-027).
 */
var QB_PREP_NEXT_STATUS = {
  accepted: "preparing",
  preparing: "ready"
};

var QB_ORDER_STATUS_LABELS = {
  accepted: "Accepted",
  preparing: "Preparing",
  ready: "Ready for Pickup",
  pickedup: "Picked Up",
  delivered: "Delivered",
  cancelled: "Cancelled"
};

// Statuses the restaurant still has to act on or hand over.
var QB_RESTAURANT_ACTIVE_STATUSES = ["accepted", "preparing", "ready"];

/* Same sample orders as Order History / Tracking (QB-DEV-026) when none are saved yet. */
function qbLoadOrdersForRestaurantPages() {
  var orders = JSON.parse(localStorage.getItem("quickbite_orders"));
  if (!orders) {
    orders = [
      { id: "QB-1048", restaurant: "Burger House", items: 3, payment: "COD", total: 430,
        address: "House 12, Road 5, Dhanmondi, Dhaka", status: "accepted" },
      { id: "QB-1034", restaurant: "Spice Kitchen", items: 4, payment: "COD", total: 740,
        address: "House 12, Road 5, Dhanmondi, Dhaka", status: "delivered" },
      { id: "QB-1015", restaurant: "Pizza Corner", items: 2, payment: "COD", total: 310,
        address: "House 12, Road 5, Dhanmondi, Dhaka", status: "cancelled" }
    ];
    localStorage.setItem("quickbite_orders", JSON.stringify(orders));
  }
  return orders;
}

/* Only this restaurant's orders (the manager never sees other restaurants' orders). */
function qbOrdersForRestaurant(restaurantName) {
  return qbLoadOrdersForRestaurantPages().filter(function (order) {
    return order.restaurant === restaurantName;
  });
}

function qbOrderStatusLabel(status) {
  return QB_ORDER_STATUS_LABELS[status] || status;
}

function qbOrderChipClass(status) {
  if (status === "accepted") {
    return "chip chip-yellow";
  }
  if (status === "preparing") {
    return "chip chip-blue";
  }
  if (status === "ready" || status === "pickedup" || status === "delivered") {
    return "chip chip-green";
  }
  if (status === "cancelled") {
    return "chip chip-red";
  }
  return "chip chip-grey";
}

/*
 * Moves an order one step forward for its own restaurant.
 * `expectedStatus` is the status the manager saw, so a change made meanwhile
 * (for example a customer cancellation) is detected instead of overwritten.
 * Returns { ok, order, message }.
 */
function qbAdvanceOrderPreparation(orderId, restaurantName, expectedStatus) {
  var orders = qbLoadOrdersForRestaurantPages();
  var order = null;
  for (var i = 0; i < orders.length; i++) {
    if (orders[i].id === orderId) {
      order = orders[i];
    }
  }

  if (!order || order.restaurant !== restaurantName) {
    return { ok: false, order: null, message: "This order does not belong to your restaurant." };
  }

  if (order.status !== expectedStatus) {
    return {
      ok: false,
      order: order,
      message: order.status === "cancelled"
        ? "This order was cancelled before you started preparing it."
        : "This order is now " + qbOrderStatusLabel(order.status) + ". The page has been refreshed."
    };
  }

  var next = QB_PREP_NEXT_STATUS[order.status];
  if (!next) {
    return { ok: false, order: order, message: "This order cannot move to another preparation step." };
  }

  order.status = next;
  if (next === "preparing") {
    order.preparingAt = new Date().toISOString();
  } else {
    order.readyAt = new Date().toISOString();
  }
  localStorage.setItem("quickbite_orders", JSON.stringify(orders));

  return {
    ok: true,
    order: order,
    message: next === "preparing"
      ? "Order #" + order.id + " is now Preparing. The customer can no longer cancel it."
      : "Order #" + order.id + " is Ready for Pickup. The assigned rider can now pick it up."
  };
}
