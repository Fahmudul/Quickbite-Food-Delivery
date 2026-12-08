document.addEventListener("DOMContentLoaded", function () {

  var zoneSelect = document.getElementById("deliveryArea");

  // Integration (QB-DEV-009/012): restaurants approved by the admin get a card too,
  // copied from the Burger House card and linked to restaurant-menu.html?id=...
  if (typeof qbGetRestaurants === "function") {
    var templateCard = document.querySelector('.restaurant-card[data-restaurant-id="r-1"]');
    qbGetRestaurants().forEach(function (restaurant) {
      if (!templateCard || document.querySelector('.restaurant-card[data-restaurant-id="' + restaurant.id + '"]')) {
        return;
      }
      var newCard = templateCard.cloneNode(true);
      newCard.setAttribute("data-restaurant-id", restaurant.id);
      newCard.href = "restaurant-menu.html?id=" + encodeURIComponent(restaurant.id);
      templateCard.parentNode.appendChild(newCard);
    });
  }

  var restaurantCards = document.querySelectorAll(".restaurant-card");
  var noResultsMessage = document.getElementById("noResultsMessage");

  // Integration (QB-DEV-012): a card linked to a restaurant record uses the
  // manager's saved profile and delivery zones (features/restaurant/restaurant-store.js).
  if (typeof qbFindRestaurantById === "function") {
    restaurantCards.forEach(function (card) {
      var restaurantId = card.getAttribute("data-restaurant-id");
      var restaurant = restaurantId ? qbFindRestaurantById(restaurantId) : null;
      if (!restaurant) {
        return;
      }

      card.querySelector(".restaurant-name").textContent = restaurant.name;
      card.querySelector(".restaurant-meta").textContent = restaurant.cuisine + " • 20-30 min";
      // A restaurant may serve several zones (FR-06); data-zone holds them space-separated.
      card.setAttribute("data-zone", qbRestaurantActiveZones(restaurant).join(" ").toLowerCase());

      // QB-DEV-013: operating status. Closed restaurants stay visible but cannot take carts (FR-08).
      var badge = card.querySelector(".status-badge");
      badge.textContent = QB_RESTAURANT_STATUS[restaurant.status];
      badge.classList.toggle("status-badge-closed", restaurant.status === "closed");
      badge.classList.toggle("status-badge-stopping", restaurant.status === "stopping");
      card.classList.toggle("is-closed", restaurant.status === "closed");
    });
  }

  function filterByZone() {
    var selectedZone = zoneSelect.value;
    var visibleCount = 0;

    restaurantCards.forEach(function (card) {
      var cardZones = (card.getAttribute("data-zone") || "").split(" ");
      if (cardZones.indexOf(selectedZone) !== -1) {
        card.classList.remove("hidden");
        visibleCount++;
      } else {
        card.classList.add("hidden");
      }
    });

    if (visibleCount === 0) {
      noResultsMessage.classList.remove("hidden");
    } else {
      noResultsMessage.classList.add("hidden");
    }
  }

  zoneSelect.addEventListener("change", filterByZone);

  filterByZone();

  restaurantCards.forEach(function (card) {
    if (card.classList.contains("is-closed")) {
      card.addEventListener("click", function (event) {
        event.preventDefault();
        alert("This restaurant is closed right now and is not accepting orders.");
      });
    }
  });

  var cartCountBadge = document.getElementById("cartCount");
  var cartData = JSON.parse(localStorage.getItem("quickbite_cart"));

  if (cartCountBadge && cartData && cartData.items && cartData.items.length > 0) {
    var totalItems = 0;
    for (var i = 0; i < cartData.items.length; i++) {
      totalItems += cartData.items[i].qty;
    }
    cartCountBadge.textContent = totalItems;
  }
});
