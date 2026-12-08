// Integration (QB-DEV-012/013/014/015): this page shows the restaurant named by ?id=
// (default "r-1", Burger House) as saved by its manager (features/restaurant/restaurant-store.js).
var MENU_RESTAURANT_ID = new URLSearchParams(window.location.search).get("id") || "r-1";
var menuRestaurant = typeof qbFindRestaurantById === "function" ? qbFindRestaurantById(MENU_RESTAURANT_ID) : null;
if (!menuRestaurant && typeof qbFindRestaurantById === "function") {
  MENU_RESTAURANT_ID = "r-1";
  menuRestaurant = qbFindRestaurantById(MENU_RESTAURANT_ID);
}
var CURRENT_RESTAURANT = menuRestaurant ? menuRestaurant.name : "Burger House";

/* QB-DEV-013: header name, cuisine and operating status, plus a notice when ordering is paused. */
function showRestaurantHeader() {
  if (!menuRestaurant) {
    return;
  }

  document.querySelector(".restaurant-header-name").textContent = menuRestaurant.name;
  document.querySelector(".restaurant-header-meta").textContent = menuRestaurant.cuisine + " • 20-30 min";
  document.title = "QuickBite | " + menuRestaurant.name + " Menu";

  var badge = document.querySelector(".restaurant-header-info .status-badge");
  badge.textContent = QB_RESTAURANT_STATUS[menuRestaurant.status];
  badge.classList.toggle("status-badge-closed", menuRestaurant.status === "closed");
  badge.classList.toggle("status-badge-stopping", menuRestaurant.status === "stopping");

  if (menuRestaurant.status !== "accepting") {
    var notice = document.createElement("p");
    notice.className = "menu-notice";
    notice.textContent = menuRestaurant.status === "closed"
      ? menuRestaurant.name + " is closed right now and is not taking new orders."
      : menuRestaurant.name + " has stopped taking new orders. Carts that are already reserved can still check out.";
    var menuList = document.querySelector(".menu-list");
    menuList.parentNode.insertBefore(notice, menuList);
  }
}

/*
 * QB-DEV-014/015: build the menu from the manager's saved items, using the same
 * markup as the static sample items. Customers see only Available or
 * Unavailable, never the stock quantity (FR-12).
 */
function renderMenuFromStore() {
  if (!menuRestaurant) {
    return;
  }

  var menuList = document.querySelector(".menu-list");
  menuList.innerHTML = "";

  if (menuRestaurant.menu.length === 0) {
    var empty = document.createElement("p");
    empty.className = "menu-notice";
    empty.textContent = "This restaurant has not added any menu items yet.";
    menuList.appendChild(empty);
    return;
  }

  menuRestaurant.menu.forEach(function (item) {
    var available = qbIsItemAvailable(menuRestaurant, item);

    var row = document.createElement("div");
    row.className = "menu-item";
    row.setAttribute("data-name", item.name);
    row.setAttribute("data-price", item.price);

    var image = document.createElement("div");
    image.className = "menu-item-image";
    if (item.image) {
      var img = document.createElement("img");
      img.src = item.image;
      img.alt = item.name;
      image.appendChild(img);
    } else {
      image.textContent = "Food image";
    }

    var info = document.createElement("div");
    info.className = "menu-item-info";
    var name = document.createElement("h3");
    name.className = "menu-item-name";
    name.textContent = item.name;
    var desc = document.createElement("p");
    desc.className = "menu-item-desc";
    desc.textContent = item.description;
    var price = document.createElement("p");
    price.className = "menu-item-price";
    price.textContent = "৳" + item.price;
    info.appendChild(name);
    info.appendChild(desc);
    info.appendChild(price);

    var actions = document.createElement("div");
    actions.className = "menu-item-actions";
    var badge = document.createElement("span");
    badge.className = available ? "status-badge" : "status-badge status-badge-closed";
    badge.textContent = available ? "Available" : "Unavailable";
    var button = document.createElement("button");
    button.type = "button";
    button.className = "btn-add-cart";
    button.textContent = "Add to cart";
    button.disabled = !available;
    actions.appendChild(badge);
    actions.appendChild(button);

    row.appendChild(image);
    row.appendChild(info);
    row.appendChild(actions);
    menuList.appendChild(row);
  });
}

document.addEventListener("DOMContentLoaded", function () {

  showRestaurantHeader();
  renderMenuFromStore();

  var addButtons = document.querySelectorAll(".btn-add-cart");

  addButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      var menuItem = button.closest(".menu-item");
      var itemName = menuItem.getAttribute("data-name");
      var itemPrice = Number(menuItem.getAttribute("data-price"));

      // Integration (QB-DEV-013/014/015): operating status, item availability and
      // unreserved quantity must allow one more unit before it is reserved (FR-09, FR-12, FR-17).
      if (menuRestaurant) {
        menuRestaurant = qbFindRestaurantById(MENU_RESTAURANT_ID);
        var check = qbCanReserveItem(menuRestaurant, itemName, 1);
        if (!check.ok) {
          alert(check.message);
          return;
        }
      }

      var cart = JSON.parse(localStorage.getItem("quickbite_cart"));

      // Integration (QB-DEV-020): an expired cart from this restaurant is an unreserved
      // draft. It must be reserved again (CUST-04) before more items are added.
      if (menuRestaurant && cart && cart.items && cart.items.length > 0 &&
          cart.restaurant === CURRENT_RESTAURANT && !qbCartIsReserved(cart)) {
        alert("Your cart reservation has expired. Reserve your cart again before adding more items.");
        window.location.href = "expired-cart.html";
        return;
      }

      if (!cart || !cart.items || cart.items.length === 0) {
        addItemToNewCart(itemName, itemPrice);
      } else if (cart.restaurant === CURRENT_RESTAURANT) {
        addItemToExistingCart(cart, itemName, itemPrice);
      } else {
        localStorage.setItem("quickbite_pendingSwitch", JSON.stringify({
          restaurant: CURRENT_RESTAURANT,
          item: { name: itemName, price: itemPrice, qty: 1 }
        }));
        window.location.href = "active-cart.html";
        return;
      }

      showAddedFeedback(button);
      updateCartBadge();
    });
  });

  function addItemToNewCart(itemName, itemPrice) {
    var newCart = {
      restaurant: CURRENT_RESTAURANT,
      items: [{ name: itemName, price: itemPrice, qty: 1 }],
      reservedAt: Date.now() // first item starts the single 15-minute window (FR-14, BR-04)
    };
    localStorage.setItem("quickbite_cart", JSON.stringify(newCart));
  }

  function addItemToExistingCart(cart, itemName, itemPrice) {
    var existingItem = null;
    for (var i = 0; i < cart.items.length; i++) {
      if (cart.items[i].name === itemName) {
        existingItem = cart.items[i];
        break;
      }
    }

    if (existingItem) {
      existingItem.qty = existingItem.qty + 1;
    } else {
      cart.items.push({ name: itemName, price: itemPrice, qty: 1 });
    }

    localStorage.setItem("quickbite_cart", JSON.stringify(cart));
  }

  function showAddedFeedback(button) {
    var originalText = button.textContent;
    button.textContent = "Added!";
    button.disabled = true;

    setTimeout(function () {
      button.textContent = originalText;
      button.disabled = false;
      refreshItemAvailability(button.closest(".menu-item"));
    }, 1000);
  }

  // Integration (QB-DEV-015): reserving the last unit makes the item Unavailable.
  function refreshItemAvailability(menuItem) {
    if (!menuRestaurant || !menuItem) {
      return;
    }
    menuRestaurant = qbFindRestaurantById(MENU_RESTAURANT_ID);
    var item = qbFindMenuItemByName(menuRestaurant, menuItem.getAttribute("data-name"));
    var available = item ? qbIsItemAvailable(menuRestaurant, item) : false;
    var badge = menuItem.querySelector(".status-badge");
    badge.textContent = available ? "Available" : "Unavailable";
    badge.classList.toggle("status-badge-closed", !available);
    menuItem.querySelector(".btn-add-cart").disabled = !available;
  }

  function updateCartBadge() {
    var cartCountBadge = document.getElementById("cartCount");
    if (!cartCountBadge) {
      return;
    }

    var cart = JSON.parse(localStorage.getItem("quickbite_cart"));
    var totalItems = 0;

    if (cart && cart.items) {
      for (var i = 0; i < cart.items.length; i++) {
        totalItems += cart.items[i].qty;
      }
    }

    cartCountBadge.textContent = totalItems > 0 ? totalItems : "";
  }

  updateCartBadge();
});
