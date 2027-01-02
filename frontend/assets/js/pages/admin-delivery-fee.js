// ADMIN-07 Delivery fee settings (QB-DEV-011, FR-10).
// The fee is read from and saved to PHP: GET and PUT /api/settings/delivery-fee.
import { apiRequest } from "../core/api.js";
import { requireRole } from "../core/session.js";

const feeForm = document.getElementById("feeForm");
const newFeeInput = document.getElementById("newFee");
const currentFeeText = document.getElementById("currentFee");
const feeError = document.getElementById("feeError");
const feeMessage = document.getElementById("feeMessage");
const updateFeeButton = document.getElementById("updateFeeButton");
const pageMessage = document.getElementById("pageMessage");

// The saved fee as a number, or null until it has loaded.
let currentFee = null;

function showCurrentFee(fee) {
  currentFee = Number(fee);
  currentFeeText.textContent = `৳ ${currentFee.toFixed(2).replace(/\.00$/, "")}`;
}

function setFormEnabled(enabled) {
  newFeeInput.disabled = !enabled;
  updateFeeButton.disabled = !enabled;
}

function showPageError(message) {
  pageMessage.textContent = message;
  pageMessage.hidden = message === "";
}

function clearMessages() {
  feeError.textContent = "";
  feeMessage.textContent = "";
  newFeeInput.classList.remove("fee-invalid");
  newFeeInput.removeAttribute("aria-invalid");
}

function showFeeError(message) {
  feeError.textContent = message;
  newFeeInput.classList.add("fee-invalid");
  newFeeInput.setAttribute("aria-invalid", "true");
  newFeeInput.focus();
}

// A quick check to help the user. PHP checks the same rules again, and only PHP decides.
function checkFee(value) {
  if (value === "") {
    return "Please enter the delivery fee.";
  }
  if (!/^[0-9]+(\.[0-9]{1,2})?$/.test(value)) {
    return "Enter a valid amount with up to 2 decimal places.";
  }
  if (Number(value) > 10000) {
    return "The delivery fee cannot exceed ৳10,000.";
  }
  if (Number(value) === currentFee) {
    return "This is already the current delivery fee.";
  }
  return "";
}

feeForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearMessages();
  showPageError("");

  const newFee = newFeeInput.value.trim();
  const error = checkFee(newFee);
  if (error !== "") {
    showFeeError(error);
    return;
  }

  // Disabled until PHP answers, so a double click cannot send the form twice.
  updateFeeButton.disabled = true;

  try {
    const result = await apiRequest("/settings/delivery-fee", {
      method: "PUT",
      body: { fixed_delivery_fee: newFee },
    });
    showCurrentFee(result.data.fixed_delivery_fee);
    feeForm.reset();
    feeMessage.textContent = "Delivery fee updated successfully.";
  } catch (requestError) {
    if (requestError.errors && requestError.errors.fixed_delivery_fee) {
      showFeeError(requestError.errors.fixed_delivery_fee);
    } else {
      showPageError(requestError.message);
    }
  } finally {
    updateFeeButton.disabled = false;
  }
});

newFeeInput.addEventListener("input", clearMessages);

async function start() {
  // The form stays off until the current fee has loaded.
  setFormEnabled(false);

  try {
    await requireRole("Administrator");
    const result = await apiRequest("/settings/delivery-fee");
    showCurrentFee(result.data.fixed_delivery_fee);
    setFormEnabled(true);
  } catch (error) {
    currentFeeText.textContent = "Not available";
    showPageError(error.message);
  }
}

start();
