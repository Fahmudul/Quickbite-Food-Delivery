/*
 * CUST-04 Expired Cart — Reserve Again (QB-DEV-020, SRS FR-16, BR-06, section 4.4).
 *
 * After the 15-minute window ends, the reserved stock is released but the
 * customer's selections stay as an unreserved draft (quickbite_cart without a
 * valid reservation). "Reserve again":
 *   - rechecks restaurant status, coverage, availability and stock for ALL items;
 *   - succeeds for the whole draft or reserves nothing;
 *   - uses current prices (not the expired snapshot) and shows any change;
 *   - starts a new 15-minute window on success.
 *
 * The PHP API must do the re-reservation in one MySQL transaction (atomic batch).
 */
document.addEventListener("DOMContentLoaded", function () {

  var draftLayout = document.getElementById("draftLayout");
  var draftItems = document.getElementById("draftItems");
  var resultBox = document.getElementById("resultBox");
  var summaryRestaurant = document.getElementById("summaryRestaurant");
  var summaryTotal = document.getElementById("summaryTotal");
  var reserveBtn = document.getElementById("reserveBtn");
  var goToCartLink = document.getElementById("goToCartLink");

  function getCart() {
    return JSON.parse(localStorage.getItem("quickbite_cart")) || { restaurant: "", items: [] };
  }

  function saveCart(cart) {
    localStorage.setItem("quickbite_cart", JSON.stringify(cart));
  }

  function showState(title, text, linkText, linkHref) {
    draftLayout.classList.add("hidden");
    document.getElementById("pageTitle").textContent = title;
    document.getElementById("stateTitle").textContent = title;
    document.getElementById("stateText").textContent = text;
    var link = document.getElementById("stateLink");
    link.textContent = linkText;
    link.href = linkHref;
    document.getElementById("stateCard").classList.remove("hidden");
  }

  /* Problem that would stop this one line from being reserved now, or "" if none. */
  function lineProblem(restaurant, line) {
    var item = qbFindMenuItemByName(restaurant, line.name);
    if (!item) {
      return "No longer on the menu.";
    }
    if (!item.enabled) {
      return "Unavailable right now.";
    }
    // The draft holds no reservation, so all unreserved stock counts.
    if (qbUnreservedQuantity(restaurant, item) < line.qty) {
      return "Not enough available for " + line.qty + ".";
    }
    return "";
  }

  function restaurantProblem(restaurant) {
    if (!restaurant) {
      return "This restaurant is no longer available.";
    }
    if (restaurant.status === "closed") {
      return restaurant.name + " is closed right now.";
    }
    if (restaurant.status === "stopping") {
      return restaurant.name + " has stopped taking new orders right now.";
    }
    if (qbRestaurantActiveZones(restaurant).length === 0) {
      return restaurant.name + " is not delivering to any zone right now.";
    }
    return "";
  }

  function currentPrice(restaurant, line) {
    var item = restaurant ? qbFindMenuItemByName(restaurant, line.name) : null;
    return item ? item.price : line.price;
  }

  function buildLine(restaurant, line, index) {
    var problem = restaurant ? lineProblem(restaurant, line) : "";
    var price = currentPrice(restaurant, line);

    var row = document.createElement("div");
    row.className = "draft-item" + (problem ? " has-problem" : "");

    var info = document.createElement("div");
    var name = document.createElement("h3");
    name.className = "draft-name";
    name.textContent = line.name;
    var meta = document.createElement("p");
    meta.className = "draft-meta";
    meta.appendChild(document.createTextNode("Qty " + line.qty + " • "));
    if (price !== line.price) {
      var oldPrice = document.createElement("span");
      oldPrice.className = "price-old";
      oldPrice.textContent = "৳" + line.price;
      meta.appendChild(oldPrice);
    }
    var newPrice = document.createElement("span");
    newPrice.className = "price-new";
    newPrice.textContent = "৳" + price + " each";
    meta.appendChild(newPrice);
    if (price !== line.price) {
      var changed = document.createElement("span");
      changed.className = "price-changed";
      changed.textContent = "Price changed";
      meta.appendChild(changed);
    }
    info.appendChild(name);
    info.appendChild(meta);
    if (problem) {
      var problemText = document.createElement("p");
      problemText.className = "draft-problem";
      problemText.textContent = problem;
      info.appendChild(problemText);
    }

    var actions = document.createElement("div");
    actions.className = "draft-actions";
    var badge = document.createElement("span");
    badge.className = "draft-badge " + (problem ? "is-problem" : "is-ok");
    badge.textContent = problem ? "Unavailable" : "Available";
    var remove = document.createElement("a");
    remove.href = "#";
    remove.className = "remove-link";
    remove.textContent = "Remove";
    remove.addEventListener("click", function (event) {
      event.preventDefault();
      removeLine(index);
    });
    actions.appendChild(badge);
    actions.appendChild(remove);

    row.appendChild(info);
    row.appendChild(actions);
    return row;
  }

  function render() {
    var cart = getCart();

    if (!cart.items || cart.items.length === 0) {
      showState("Your cart is empty", "There is no draft to reserve. Add something from a restaurant's menu first.",
        "Browse restaurants", "restaurant-discovery.html");
      return;
    }

    if (qbCartIsReserved(cart)) {
      showState("Your cart is still reserved", "Your reservation is still valid, so you can continue to checkout from your cart.",
        "Go to cart", "active-cart.html");
      return;
    }

    var restaurant = qbFindRestaurantByName(cart.restaurant);
    summaryRestaurant.textContent = "From " + cart.restaurant;

    draftItems.innerHTML = "";
    var total = 0;
    cart.items.forEach(function (line, index) {
      draftItems.appendChild(buildLine(restaurant, line, index));
      total += currentPrice(restaurant, line) * line.qty;
    });
    summaryTotal.textContent = "৳" + total;
  }

  function removeLine(index) {
    var cart = getCart();
    cart.items.splice(index, 1);
    if (cart.items.length === 0) {
      cart.restaurant = "";
      delete cart.reservedAt;
    }
    saveCart(cart);
    resultBox.classList.add("hidden");
    render();
  }

  function showResult(type, heading, lines) {
    resultBox.className = "result-box " + type;
    resultBox.innerHTML = "";
    var strong = document.createElement("strong");
    strong.textContent = heading;
    resultBox.appendChild(strong);
    if (lines.length > 0) {
      var list = document.createElement("ul");
      lines.forEach(function (text) {
        var li = document.createElement("li");
        li.textContent = text;
        list.appendChild(li);
      });
      resultBox.appendChild(list);
    }
  }

  reserveBtn.addEventListener("click", function () {
    var cart = getCart();
    var restaurant = qbFindRestaurantByName(cart.restaurant);

    // 1. Check everything first. Nothing is reserved unless every check passes.
    var problems = [];
    var restaurantIssue = restaurantProblem(restaurant);
    if (restaurantIssue) {
      problems.push(restaurantIssue);
    } else {
      cart.items.forEach(function (line) {
        var issue = lineProblem(restaurant, line);
        if (issue) {
          problems.push(line.name + ": " + issue);
        }
      });
    }

    if (problems.length > 0) {
      showResult("result-error", "Nothing was reserved. Fix these items, or remove them, and try again:", problems);
      render();
      return;
    }

    // Show the rows as they were checked (old → new prices) before saving the new prices.
    render();

    // 2. Reserve the whole draft at current prices and start a new window.
    var priceChanges = [];
    cart.items.forEach(function (line) {
      var price = currentPrice(restaurant, line);
      if (price !== line.price) {
        priceChanges.push(line.name + ": ৳" + line.price + " → ৳" + price);
        line.price = price;
      }
    });
    cart.reservedAt = Date.now();
    saveCart(cart);

    showResult("result-success",
      "Your cart is reserved again. A new 15-minute window has started." +
        (priceChanges.length > 0 ? " These prices changed:" : " Prices are unchanged."),
      priceChanges);

    document.getElementById("pageTitle").textContent = "Your cart is reserved again";
    reserveBtn.disabled = true;
    goToCartLink.classList.remove("hidden");
    document.getElementById("summaryNote").classList.add("hidden");
    draftItems.querySelectorAll(".remove-link").forEach(function (link) {
      link.classList.add("hidden");
    });
    draftItems.querySelectorAll(".draft-badge").forEach(function (badge) {
      badge.className = "draft-badge is-ok";
      badge.textContent = "Reserved";
    });
  });

  render();
});
