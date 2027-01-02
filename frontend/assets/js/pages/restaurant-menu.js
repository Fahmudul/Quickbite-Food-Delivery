// CUST-02 Restaurant Menu (QB-DEV-016, FR-08, FR-12).
// PHP sends only is_available, never the stock number.
import { apiRequest } from "../core/api.js";
import { requireRole } from "../core/session.js";
import { createElement, createStatusBadge } from "../features/restaurant/restaurant-display.js";

const header = document.getElementById("restaurantHeader");
const menuSection = document.getElementById("menuSection");
const menuList = document.getElementById("menuList");
const message = document.getElementById("pageMessage");

const NOT_ACCEPTING = {
  "Stopping New Orders": "This restaurant has stopped taking new orders for now. You can still look at the menu.",
  Closed: "This restaurant is closed right now. You can still look at the menu.",
};

function showMessage(text) {
  message.textContent = text;
  message.hidden = text === "";
}

function showRestaurant(restaurant, zones) {
  document.title = `QuickBite | ${restaurant.name} Menu`;
  document.getElementById("restaurantImage").textContent = restaurant.name.charAt(0).toUpperCase();
  document.getElementById("restaurantName").textContent = restaurant.name;
  document.getElementById("restaurantMeta").textContent = restaurant.cuisine || "Restaurant";
  document.getElementById("restaurantDescription").textContent = restaurant.description || "";
  document.getElementById("restaurantZones").textContent =
    `Delivers to ${zones.map((zone) => zone.zone_name).join(", ")}`;
  document.getElementById("restaurantStatus").replaceChildren(createStatusBadge(restaurant.order_acceptance_status));
  header.hidden = false;
}

function buildItemImage(item) {
  const box = createElement("div", "menu-item-image");
  if (!item.image_url) {
    box.textContent = "No image";
    return box;
  }
  const image = document.createElement("img");
  // image_url is like "storage/uploads/menu/abc.jpg", counted from the project folder.
  image.src = new URL(`../../../../${item.image_url}`, import.meta.url).href;
  image.alt = item.name;
  box.append(image);
  return box;
}

function buildItem(item) {
  const info = createElement("div", "menu-item-info");
  info.append(
    createElement("h4", "menu-item-name", item.name),
    createElement("p", "menu-item-desc", item.description),
    createElement("p", "menu-item-price", `৳${Number(item.price).toFixed(2).replace(".00", "")}`),
  );

  const actions = createElement("div", "menu-item-actions");
  const badge = createElement("span", "status-badge", item.is_available ? "Available" : "Unavailable");
  badge.classList.toggle("status-badge-closed", !item.is_available);

  // The cart API is QB-DEV-018. Until then the button stays disabled.
  const button = createElement("button", "btn-add-cart", "Add to cart");
  button.type = "button";
  button.disabled = true;
  actions.append(badge, button);

  const row = createElement("article", "menu-item");
  row.append(buildItemImage(item), info, actions);
  return row;
}

// The items arrive sorted by category, so a new heading starts when the category changes.
function showMenu(items) {
  let category = null;
  for (const item of items) {
    if (item.category !== category) {
      category = item.category;
      menuList.append(createElement("h3", "menu-category", category));
    }
    menuList.append(buildItem(item));
  }
  menuSection.hidden = false;
}

async function start() {
  await requireRole("Customer");

  const restaurantId = new URLSearchParams(window.location.search).get("id");
  if (!restaurantId) {
    showMessage("Choose a restaurant from the Restaurants page first.");
    return;
  }

  const { restaurant, zones, menu_items: items } =
    (await apiRequest(`/restaurants/menu?id=${encodeURIComponent(restaurantId)}`)).data;

  showRestaurant(restaurant, zones);
  showMenu(items);

  const notices = [NOT_ACCEPTING[restaurant.order_acceptance_status]];
  if (items.length === 0) {
    notices.push("This restaurant has not added any menu items yet.");
  }
  showMessage(notices.filter(Boolean).join(" "));
}

start().catch((error) => showMessage(error.message));
