/*
 * RM-02 Restaurant Profile & Coverage (QB-DEV-012, SRS FR-06, BR-03).
 *
 * - The manager edits only their own restaurant (qbGetCurrentManagerRestaurant).
 * - Zones come from the administrator's list (ADMIN-06); only active ones can be chosen.
 * - At least one active zone is required so the restaurant can accept new orders.
 * - Saving does not touch existing orders: each order keeps its own address copy.
 *
 * The PHP API must reject other restaurants and invalid/inactive zone IDs (server-side).
 * Sidebar navigation is built by assets/js/core/navigation.js.
 */
var pageMain = document.getElementById("pageMain");
var restaurant = qbGetCurrentManagerRestaurant();

var profileForm = document.getElementById("profileForm");
var zoneList = document.getElementById("zoneList");
var messageBox = document.getElementById("messageBox");

var inputs = {
  name: document.getElementById("restaurantName"),
  cuisine: document.getElementById("cuisine"),
  phone: document.getElementById("phone"),
  address: document.getElementById("address"),
  description: document.getElementById("description")
};

var fieldNames = ["name", "cuisine", "phone", "address", "description"];

function setError(name, message) {
  document.getElementById(name + "Error").textContent = message;
  document.getElementById(name + "Field").classList.add("field-error");
}

function clearErrors() {
  for (var i = 0; i < fieldNames.length; i++) {
    document.getElementById(fieldNames[i] + "Error").textContent = "";
    document.getElementById(fieldNames[i] + "Field").classList.remove("field-error");
  }
  document.getElementById("zonesError").textContent = "";
  zoneList.classList.remove("field-error");
}

function showMessage(text, type) {
  messageBox.textContent = text;
  messageBox.className = "message-box " + type;
}

function buildZoneOption(zone) {
  var label = qbMakeElement("label", "zone-option");
  var checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.name = "zones";
  checkbox.value = zone.name;
  checkbox.checked = zone.active && restaurant.zones.indexOf(zone.name) !== -1;
  checkbox.disabled = !zone.active;

  label.appendChild(checkbox);
  label.appendChild(qbMakeElement("span", "", zone.name));

  if (!zone.active) {
    label.classList.add("is-inactive");
    label.appendChild(qbMakeElement("small", "", "Inactive"));
  }

  function markChecked() {
    label.classList.toggle("is-checked", checkbox.checked);
  }
  checkbox.addEventListener("change", function () {
    markChecked();
    clearErrors();
  });
  markChecked();

  return label;
}

function fillForm() {
  inputs.name.value = restaurant.name;
  inputs.cuisine.value = restaurant.cuisine;
  inputs.phone.value = restaurant.phone;
  inputs.address.value = restaurant.address;
  inputs.description.value = restaurant.description;

  zoneList.innerHTML = "";
  for (var i = 0; i < QB_DELIVERY_ZONES.length; i++) {
    zoneList.appendChild(buildZoneOption(QB_DELIVERY_ZONES[i]));
  }
}

function selectedZones() {
  var activeNames = qbActiveZoneNames();
  var checked = zoneList.querySelectorAll('input[name="zones"]:checked');
  var zones = [];
  for (var i = 0; i < checked.length; i++) {
    // Only active, admin-defined zones are accepted (FR-05).
    if (activeNames.indexOf(checked[i].value) !== -1) {
      zones.push(checked[i].value);
    }
  }
  return zones;
}

function validate(values, zones) {
  var valid = true;

  if (values.name.length < 2 || values.name.length > 60) {
    setError("name", "Restaurant name must be between 2 and 60 characters.");
    valid = false;
  }
  if (values.cuisine.length < 2 || values.cuisine.length > 40) {
    setError("cuisine", "Cuisine must be between 2 and 40 characters.");
    valid = false;
  }
  if (!/^(\+88)?01[3-9][0-9]{8}$/.test(values.phone)) {
    setError("phone", "Enter a valid phone number, e.g. 01712345678.");
    valid = false;
  }
  if (values.address.length < 5 || values.address.length > 150) {
    setError("address", "Address must be between 5 and 150 characters.");
    valid = false;
  }
  if (values.description.length > 200) {
    setError("description", "Description cannot be more than 200 characters.");
    valid = false;
  }
  if (zones.length === 0) {
    document.getElementById("zonesError").textContent =
      "Choose at least one active delivery zone. Your restaurant needs one to accept new orders.";
    zoneList.classList.add("field-error");
    valid = false;
  }

  return valid;
}

if (!restaurant) {
  qbShowNoRestaurantNotice(pageMain);
} else {
  fillForm();

  for (var i = 0; i < fieldNames.length; i++) {
    inputs[fieldNames[i]].addEventListener("input", clearErrors);
  }

  profileForm.addEventListener("submit", function (event) {
    event.preventDefault();
    clearErrors();
    messageBox.classList.add("hidden");

    var values = {
      name: inputs.name.value.trim().replace(/\s+/g, " "),
      cuisine: inputs.cuisine.value.trim().replace(/\s+/g, " "),
      phone: inputs.phone.value.trim(),
      address: inputs.address.value.trim().replace(/\s+/g, " "),
      description: inputs.description.value.trim()
    };
    var zones = selectedZones();

    if (!validate(values, zones)) {
      showMessage("Please fix the highlighted fields.", "message-error");
      return;
    }

    // Re-read so this save does not overwrite menu or status changes from other pages.
    var latest = qbGetCurrentManagerRestaurant();
    latest.name = values.name;
    latest.cuisine = values.cuisine;
    latest.phone = values.phone;
    latest.address = values.address;
    latest.description = values.description;
    latest.zones = zones;
    qbSaveRestaurant(latest);
    restaurant = latest;

    showMessage("Profile saved. " + latest.name + " now delivers to " + zones.join(", ") + ".", "message-success");
  });
}
