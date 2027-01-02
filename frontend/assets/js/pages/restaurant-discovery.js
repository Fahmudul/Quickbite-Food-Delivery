// CUST-01 Restaurant Discovery (QB-DEV-016, FR-08).
import { apiRequest } from "../core/api.js";
import { requireRole } from "../core/session.js";
import { createElement, createStatusBadge } from "../features/restaurant/restaurant-display.js";

const zoneSelect = document.getElementById("deliveryArea");
const grid = document.getElementById("restaurantGrid");
const message = document.getElementById("pageMessage");

function showMessage(text) {
  message.textContent = text;
  message.classList.toggle("hidden", text === "");
}

function buildCard(restaurant) {
  const card = createElement("a", "restaurant-card");
  card.href = `restaurant-menu.html?id=${restaurant.restaurant_id}`;
  card.classList.toggle("is-closed", restaurant.order_acceptance_status !== "Accepting Orders");

  // There is no restaurant photo in this version, so show the first letter.
  const image = createElement("div", "restaurant-image", restaurant.name.charAt(0).toUpperCase());
  image.setAttribute("aria-hidden", "true");

  const info = createElement("div", "restaurant-info");
  info.append(
    createElement("h2", "restaurant-name", restaurant.name),
    createElement("p", "restaurant-meta", restaurant.cuisine || "Restaurant"),
    createStatusBadge(restaurant.order_acceptance_status),
  );

  card.append(image, info);
  return card;
}

async function loadRestaurants() {
  const zoneId = zoneSelect.value;
  grid.replaceChildren();
  showMessage("Loading restaurants...");

  // Keep the zone in the address, so Back and Refresh show the same list.
  history.replaceState(null, "", `?zone_id=${encodeURIComponent(zoneId)}`);

  let restaurants = [];
  let text = "";
  try {
    restaurants = (await apiRequest(`/restaurants?zone_id=${encodeURIComponent(zoneId)}`)).data;
    text = restaurants.length === 0 ? "No restaurants are currently serving this delivery zone." : "";
  } catch (error) {
    text = error.message;
  }

  // The customer may have chosen another zone while this one was loading.
  if (zoneSelect.value === zoneId) {
    grid.replaceChildren(...restaurants.map(buildCard));
    showMessage(text);
  }
}

// Start with the zone in the address, else the customer's default address, else the first zone.
async function chooseFirstZone() {
  const fromAddressBar = new URLSearchParams(window.location.search).get("zone_id");
  const hasZone = (id) => [...zoneSelect.options].some((option) => option.value === String(id));

  if (fromAddressBar && hasZone(fromAddressBar)) {
    zoneSelect.value = fromAddressBar;
    return;
  }

  try {
    const [defaultAddress] = (await apiRequest("/addresses")).data;
    if (defaultAddress && hasZone(defaultAddress.zone_id)) {
      zoneSelect.value = String(defaultAddress.zone_id);
    }
  } catch {
    // Only a convenience: the first zone stays selected.
  }
}

async function start() {
  await requireRole("Customer");

  // Active zones only: GET /api/zones (QB-DEV-008).
  let zones;
  try {
    zones = (await apiRequest("/zones")).data;
  } catch {
    showMessage("Delivery zones could not be loaded, so restaurants cannot be shown right now.");
    return;
  }

  if (zones.length === 0) {
    showMessage("There are no active delivery zones right now.");
    return;
  }

  for (const zone of zones) {
    const option = createElement("option", "", zone.zone_name);
    option.value = zone.zone_id;
    zoneSelect.append(option);
  }

  await chooseFirstZone();
  zoneSelect.disabled = false;
  await loadRestaurants();
}

zoneSelect.addEventListener("change", loadRestaurants);
start().catch((error) => showMessage(error.message));
