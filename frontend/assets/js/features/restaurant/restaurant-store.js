/*
 * Shared restaurant data (Yusha's tickets: QB-DEV-009, 012, 013, 014, 015, 020, 028).
 *
 * Used by the Restaurant Manager pages, the Administrator restaurant
 * application pages and the customer menu / cart / checkout pages, so a change
 * made by the manager (menu, quantity, zones, operating status) is what the
 * customer sees.
 *
 * Until the PHP backend exists, data lives in localStorage:
 *   quickbite_restaurantApplications  restaurant manager applications (AUTH-03, ADMIN-02/03)
 *   quickbite_restaurants             approved restaurants with profile, zones, status and menu
 *   quickbite_loggedInManager         email of the manager using the Restaurant Manager pages
 *
 * Ownership and permission rules here are only for the demo. The PHP API must
 * check them again on the server (SRS NFR-01, NFR-02).
 */

var QB_RESTAURANT_STATUS = {
  accepting: "Accepting Orders",
  stopping: "Stopping New Orders",
  closed: "Closed"
};

// Same sample zones as ADMIN-06 Delivery Zones (QB-DEV-008). Mirpur is inactive.
var QB_DELIVERY_ZONES = [
  { id: 1, name: "Uttara", active: true },
  { id: 2, name: "Banani", active: true },
  { id: 3, name: "Dhanmondi", active: true },
  { id: 4, name: "Mirpur", active: false }
];

var QB_MENU_CATEGORIES = ["Burgers", "Pizza", "Rice & Curry", "Sides", "Drinks", "Desserts"];

// Manager shown when a Restaurant Manager page is opened without logging in first.
var QB_DEMO_MANAGER_EMAIL = "rahim@example.com";

var QB_CART_WINDOW_MINUTES = 15;

/* ---------- storage helpers ---------- */

function qbLoadJson(key, fallback) {
  try {
    var value = JSON.parse(localStorage.getItem(key));
    return value === null ? fallback : value;
  } catch (error) {
    return fallback;
  }
}

function qbSaveJson(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

/* ---------- restaurant applications (QB-DEV-009) ---------- */

function qbSeedRestaurantApplications() {
  return [
    {
      id: "app-1",
      restaurantName: "Burger House",
      managerName: "Rahim Ahmed",
      email: "rahim@example.com",
      phone: "01712345678",
      address: "House 8, Road 5, Dhanmondi, Dhaka",
      password: "Burger123",
      date: "20 Oct 2026",
      status: "Approved",
      rejectionReason: ""
    },
    {
      id: "app-2",
      restaurantName: "Dhaka Grill",
      managerName: "Tanjim Rahman",
      email: "tanjim@example.com",
      phone: "01812345678",
      address: "Sector 7, Uttara, Dhaka",
      password: "Grill1234",
      date: "25 Oct 2026",
      status: "Pending",
      rejectionReason: ""
    },
    {
      id: "app-3",
      restaurantName: "Green Bowl Cafe",
      managerName: "Nusrat Jahan",
      email: "nusrat@example.com",
      phone: "01912345678",
      address: "Road 11, Banani, Dhaka",
      password: "Green1234",
      date: "24 Oct 2026",
      status: "Pending",
      rejectionReason: ""
    }
  ];
}

function qbGetRestaurantApplications() {
  var list = qbLoadJson("quickbite_restaurantApplications", null);
  if (!list) {
    list = qbSeedRestaurantApplications();
    qbSaveJson("quickbite_restaurantApplications", list);
  }
  return list;
}

function qbSaveRestaurantApplications(list) {
  qbSaveJson("quickbite_restaurantApplications", list);
}

function qbFindRestaurantApplication(list, id) {
  for (var i = 0; i < list.length; i++) {
    if (list[i].id === id) {
      return list[i];
    }
  }
  return null;
}

function qbFindApplicationByEmail(email) {
  var list = qbGetRestaurantApplications();
  for (var i = 0; i < list.length; i++) {
    if (list[i].email.toLowerCase() === String(email).toLowerCase()) {
      return list[i];
    }
  }
  return null;
}

/* ---------- restaurants (QB-DEV-012, 013, 014, 015) ---------- */

function qbSeedRestaurants() {
  return [
    {
      id: "r-1",
      applicationId: "app-1",
      managerEmail: "rahim@example.com",
      name: "Burger House",
      cuisine: "Burgers",
      phone: "01712345678",
      address: "House 8, Road 5, Dhanmondi, Dhaka",
      description: "Fresh burgers and fries made to order.",
      zones: ["Dhanmondi"],
      status: "accepting",
      menu: [
        { id: "item-1", name: "Classic Burger", description: "Beef patty, cheese and house sauce", price: 220, category: "Burgers", image: "", enabled: true, quantity: 20 },
        { id: "item-2", name: "Chicken Burger", description: "Grilled chicken, lettuce and mayo", price: 250, category: "Burgers", image: "", enabled: true, quantity: 15 },
        { id: "item-3", name: "French Fries", description: "Crispy fries served with ketchup", price: 150, category: "Sides", image: "", enabled: true, quantity: 30 }
      ]
    }
  ];
}

function qbGetRestaurants() {
  var list = qbLoadJson("quickbite_restaurants", null);
  if (!list) {
    list = qbSeedRestaurants();
    qbSaveJson("quickbite_restaurants", list);
  }
  return list;
}

function qbSaveRestaurant(restaurant) {
  var list = qbGetRestaurants();
  var replaced = false;
  for (var i = 0; i < list.length; i++) {
    if (list[i].id === restaurant.id) {
      list[i] = restaurant;
      replaced = true;
    }
  }
  if (!replaced) {
    list.push(restaurant);
  }
  qbSaveJson("quickbite_restaurants", list);
}

function qbFindRestaurantById(id) {
  var list = qbGetRestaurants();
  for (var i = 0; i < list.length; i++) {
    if (list[i].id === id) {
      return list[i];
    }
  }
  return null;
}

function qbFindRestaurantByName(name) {
  var list = qbGetRestaurants();
  for (var i = 0; i < list.length; i++) {
    if (list[i].name === name) {
      return list[i];
    }
  }
  return null;
}

/*
 * An approved application gets its own restaurant record so the manager can
 * continue setup. It starts Closed, with no zones and no menu.
 */
function qbCreateRestaurantFromApplication(application) {
  var restaurant = {
    id: "r-" + Date.now(),
    applicationId: application.id,
    managerEmail: application.email.toLowerCase(),
    name: application.restaurantName,
    cuisine: "",
    phone: application.phone,
    address: application.address,
    description: "",
    zones: [],
    status: "closed",
    menu: []
  };
  qbSaveRestaurant(restaurant);
  return restaurant;
}

/*
 * Returns the restaurant owned by the manager using these pages, or null when
 * that manager's application is not approved (BR-02).
 */
function qbGetCurrentManagerRestaurant() {
  var email = (localStorage.getItem("quickbite_loggedInManager") || QB_DEMO_MANAGER_EMAIL).toLowerCase();

  var application = qbFindApplicationByEmail(email);
  if (!application || application.status !== "Approved") {
    return null;
  }

  var list = qbGetRestaurants();
  for (var i = 0; i < list.length; i++) {
    if (list[i].managerEmail === email) {
      return list[i];
    }
  }

  return qbCreateRestaurantFromApplication(application);
}

/* Replaces the page content with a notice when there is no approved restaurant. */
function qbShowNoRestaurantNotice(container) {
  container.innerHTML = "";
  var box = document.createElement("div");
  box.className = "card notice-card";
  var title = document.createElement("h2");
  title.textContent = "No approved restaurant";
  var text = document.createElement("p");
  text.textContent = "Only managers whose restaurant application has been approved by an administrator can use this page.";
  var link = document.createElement("a");
  link.href = "../auth/login.html";
  link.textContent = "Back to login";
  box.appendChild(title);
  box.appendChild(text);
  box.appendChild(link);
  container.appendChild(box);
}

function qbActiveZoneNames() {
  var names = [];
  for (var i = 0; i < QB_DELIVERY_ZONES.length; i++) {
    if (QB_DELIVERY_ZONES[i].active) {
      names.push(QB_DELIVERY_ZONES[i].name);
    }
  }
  return names;
}

/* Zones the restaurant serves that are still active (FR-05, BR-03). */
function qbRestaurantActiveZones(restaurant) {
  var active = qbActiveZoneNames();
  return restaurant.zones.filter(function (zone) {
    return active.indexOf(zone) !== -1;
  });
}

function qbFindMenuItem(restaurant, itemId) {
  for (var i = 0; i < restaurant.menu.length; i++) {
    if (restaurant.menu[i].id === itemId) {
      return restaurant.menu[i];
    }
  }
  return null;
}

function qbFindMenuItemByName(restaurant, name) {
  for (var i = 0; i < restaurant.menu.length; i++) {
    if (restaurant.menu[i].name === name) {
      return restaurant.menu[i];
    }
  }
  return null;
}

/* ---------- reservations and stock (FR-12, FR-14, FR-16, FR-17) ---------- */

function qbCartIsReserved(cart) {
  if (!cart || !cart.items || cart.items.length === 0 || !cart.reservedAt) {
    return false;
  }
  return Date.now() < cart.reservedAt + QB_CART_WINDOW_MINUTES * 60 * 1000;
}

/* Quantity of an item held by a valid (not expired) cart reservation. */
function qbReservedQuantity(restaurant, itemName) {
  var cart = qbLoadJson("quickbite_cart", null);
  if (!qbCartIsReserved(cart) || cart.restaurant !== restaurant.name) {
    return 0;
  }

  var reserved = 0;
  for (var i = 0; i < cart.items.length; i++) {
    if (cart.items[i].name === itemName) {
      reserved += cart.items[i].qty;
    }
  }
  return reserved;
}

function qbUnreservedQuantity(restaurant, item) {
  return Math.max(0, item.quantity - qbReservedQuantity(restaurant, item.name));
}

/* What customers see: Available or Unavailable, never the quantity (FR-12). */
function qbIsItemAvailable(restaurant, item) {
  return item.enabled && qbUnreservedQuantity(restaurant, item) > 0;
}

/*
 * Checks whether `extraQty` more units of an item can be reserved now.
 * Returns { ok: true } or { ok: false, message: "..." }.
 */
function qbCanReserveItem(restaurant, itemName, extraQty) {
  if (restaurant.status === "closed") {
    return { ok: false, message: restaurant.name + " is closed and is not taking new orders." };
  }
  if (restaurant.status === "stopping") {
    return { ok: false, message: restaurant.name + " has stopped taking new orders right now." };
  }
  if (qbRestaurantActiveZones(restaurant).length === 0) {
    return { ok: false, message: restaurant.name + " is not delivering to any zone right now." };
  }

  var item = qbFindMenuItemByName(restaurant, itemName);
  if (!item || !item.enabled) {
    return { ok: false, message: itemName + " is unavailable right now." };
  }
  if (qbUnreservedQuantity(restaurant, item) < extraQty) {
    return { ok: false, message: "Not enough " + itemName + " is available right now." };
  }
  return { ok: true };
}

/* A placed order turns its reservation into a sale: take the quantities out of stock. */
function qbCommitOrderStock(restaurantName, lines) {
  var restaurant = qbFindRestaurantByName(restaurantName);
  if (!restaurant || !lines) {
    return;
  }
  for (var i = 0; i < lines.length; i++) {
    var item = qbFindMenuItemByName(restaurant, lines[i].name);
    if (item) {
      item.quantity = Math.max(0, item.quantity - lines[i].qty);
    }
  }
  qbSaveRestaurant(restaurant);
}

/* Cancellation before preparation returns the ordered quantities once (FR-25, BR-11). */
function qbRestoreOrderStock(order) {
  if (order.stockRestored || !order.lines) {
    return;
  }
  var restaurant = qbFindRestaurantByName(order.restaurant);
  if (!restaurant) {
    return;
  }
  for (var i = 0; i < order.lines.length; i++) {
    var item = qbFindMenuItemByName(restaurant, order.lines[i].name);
    if (item) {
      item.quantity += order.lines[i].qty;
    }
  }
  qbSaveRestaurant(restaurant);
  order.stockRestored = true;
}

/* ---------- small display helpers ---------- */

function qbStatusChipClass(status) {
  if (status === "accepting" || status === "Approved") {
    return "chip chip-green";
  }
  if (status === "closed" || status === "Rejected") {
    return "chip chip-red";
  }
  return "chip chip-yellow";
}

function qbMakeElement(tag, className, text) {
  var element = document.createElement(tag);
  if (className) {
    element.className = className;
  }
  if (text !== undefined) {
    element.textContent = text;
  }
  return element;
}

function qbMoney(amount) {
  return "৳" + amount;
}
