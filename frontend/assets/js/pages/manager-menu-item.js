/*
 * RM-04 Add or Edit Menu Item (QB-DEV-014, SRS FR-11).
 *
 * Fields: name, category, price, description, image and Enabled.
 * Quantity is not edited here; it is maintained on RM-05 Inventory (QB-DEV-015).
 * Opened with ?id=<item id> to edit; without it, a new item is added.
 *
 * Validation runs here for quick feedback; the PHP API must validate again server-side.
 * Sidebar navigation is built by assets/js/core/navigation.js.
 */
var MAX_IMAGE_BYTES = 500 * 1024;
var ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

var pageMain = document.getElementById("pageMain");
var itemForm = document.getElementById("itemForm");
var notFound = document.getElementById("notFound");
var messageBox = document.getElementById("messageBox");
var imagePreview = document.getElementById("imagePreview");
var removeImageBtn = document.getElementById("removeImageBtn");

var inputs = {
  name: document.getElementById("itemName"),
  category: document.getElementById("category"),
  price: document.getElementById("price"),
  description: document.getElementById("description"),
  image: document.getElementById("image"),
  enabled: document.getElementById("enabled")
};

var fieldNames = ["name", "category", "price", "description", "image"];

var restaurant = qbGetCurrentManagerRestaurant();
var itemId = new URLSearchParams(window.location.search).get("id");
var editingItem = null;
var imageData = "";

function setError(name, message) {
  document.getElementById(name + "Error").textContent = message;
  document.getElementById(name + "Field").classList.add("field-error");
}

function clearErrors() {
  for (var i = 0; i < fieldNames.length; i++) {
    document.getElementById(fieldNames[i] + "Error").textContent = "";
    document.getElementById(fieldNames[i] + "Field").classList.remove("field-error");
  }
  messageBox.classList.add("hidden");
}

function showMessage(text, type) {
  messageBox.textContent = text;
  messageBox.className = "message-box " + type;
}

function showImage(data) {
  imageData = data;
  imagePreview.innerHTML = "";
  if (data) {
    var img = document.createElement("img");
    img.src = data;
    img.alt = "Menu item image preview";
    imagePreview.appendChild(img);
    removeImageBtn.classList.remove("hidden");
  } else {
    imagePreview.textContent = "No image";
    removeImageBtn.classList.add("hidden");
  }
}

function fillCategories(selected) {
  var categories = QB_MENU_CATEGORIES.slice();
  // Keep a saved category that is no longer in the default list.
  if (selected && categories.indexOf(selected) === -1) {
    categories.push(selected);
  }
  for (var i = 0; i < categories.length; i++) {
    var option = document.createElement("option");
    option.value = categories[i];
    option.textContent = categories[i];
    inputs.category.appendChild(option);
  }
  inputs.category.value = selected || "";
}

function nameTaken(name) {
  for (var i = 0; i < restaurant.menu.length; i++) {
    var item = restaurant.menu[i];
    if (item.name.toLowerCase() === name.toLowerCase() && (!editingItem || item.id !== editingItem.id)) {
      return true;
    }
  }
  return false;
}

function validate(values) {
  var valid = true;

  if (values.name.length < 2 || values.name.length > 60) {
    setError("name", "Item name must be between 2 and 60 characters.");
    valid = false;
  } else if (nameTaken(values.name)) {
    setError("name", "Your menu already has an item with this name.");
    valid = false;
  } else if (editingItem && values.name !== editingItem.name && qbReservedQuantity(restaurant, editingItem.name) > 0) {
    // Carts refer to items by name, so renaming a reserved item would break that reservation.
    setError("name", "This item is reserved in an active cart. You can rename it after that reservation ends.");
    valid = false;
  }

  if (values.category === "") {
    setError("category", "Please choose a category.");
    valid = false;
  }

  if (values.priceText === "") {
    setError("price", "Price is required.");
    valid = false;
  } else if (!/^\d+$/.test(values.priceText) || values.price < 1 || values.price > 10000) {
    setError("price", "Enter a whole price between 1 and 10000 taka.");
    valid = false;
  }

  if (values.description.length < 5 || values.description.length > 200) {
    setError("description", "Description must be between 5 and 200 characters.");
    valid = false;
  }

  return valid;
}

inputs.image.addEventListener("change", function () {
  document.getElementById("imageError").textContent = "";
  document.getElementById("imageField").classList.remove("field-error");

  var file = inputs.image.files[0];
  if (!file) {
    return;
  }

  // Uploads must be checked before storing (SRS NFR-02).
  if (ALLOWED_IMAGE_TYPES.indexOf(file.type) === -1) {
    setError("image", "Please choose a JPG, PNG or WEBP image.");
    inputs.image.value = "";
    return;
  }
  if (file.size > MAX_IMAGE_BYTES) {
    setError("image", "Image must be 500 KB or smaller.");
    inputs.image.value = "";
    return;
  }

  var reader = new FileReader();
  reader.onload = function () {
    showImage(reader.result);
  };
  reader.onerror = function () {
    setError("image", "This image could not be read. Please try another file.");
  };
  reader.readAsDataURL(file);
});

removeImageBtn.addEventListener("click", function () {
  inputs.image.value = "";
  showImage("");
});

if (!restaurant) {
  qbShowNoRestaurantNotice(pageMain);
} else {
  if (itemId) {
    editingItem = qbFindMenuItem(restaurant, itemId);
  }

  if (itemId && !editingItem) {
    itemForm.classList.add("hidden");
    notFound.classList.remove("hidden");
  } else {
    if (editingItem) {
      document.getElementById("pageTitle").textContent = "Edit menu item";
      document.title = "Edit Menu Item | Restaurant Manager | QuickBite";
      inputs.name.value = editingItem.name;
      inputs.price.value = editingItem.price;
      inputs.description.value = editingItem.description;
      inputs.enabled.checked = editingItem.enabled;
      showImage(editingItem.image);
    }
    // The saved category reloads correctly when editing (QB-DEV-014 acceptance).
    fillCategories(editingItem ? editingItem.category : "");

    for (var i = 0; i < fieldNames.length - 1; i++) {
      inputs[fieldNames[i]].addEventListener("input", clearErrors);
    }

    itemForm.addEventListener("submit", function (event) {
      event.preventDefault();
      clearErrors();

      restaurant = qbGetCurrentManagerRestaurant();
      if (editingItem) {
        editingItem = qbFindMenuItem(restaurant, editingItem.id);
      }

      var values = {
        name: inputs.name.value.trim().replace(/\s+/g, " "),
        category: inputs.category.value,
        priceText: inputs.price.value.trim(),
        price: Number(inputs.price.value),
        description: inputs.description.value.trim().replace(/\s+/g, " "),
        enabled: inputs.enabled.checked
      };

      if (!validate(values)) {
        showMessage("Please fix the highlighted fields.", "message-error");
        return;
      }

      var item = editingItem;
      if (!item) {
        // New items start with quantity 0; stock is set on Inventory (QB-DEV-015).
        item = { id: "item-" + Date.now(), quantity: 0 };
        restaurant.menu.push(item);
      }
      item.name = values.name;
      item.category = values.category;
      item.price = values.price;
      item.description = values.description;
      item.image = imageData;
      item.enabled = values.enabled;

      try {
        qbSaveRestaurant(restaurant);
      } catch (error) {
        // localStorage is full (large images). The PHP API will store files on the server instead.
        setError("image", "This image is too large to save in the demo. Please choose a smaller one.");
        return;
      }

      sessionStorage.setItem("quickbite_menuSaved", item.name + " was saved." +
        (editingItem ? "" : " Set its quantity on Inventory so customers can order it."));
      window.location.href = "manager-menu.html";
    });
  }
}
