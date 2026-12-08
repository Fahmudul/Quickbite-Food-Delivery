
document.addEventListener("DOMContentLoaded", function () {

  var loginForm = document.getElementById("loginForm");
  var emailInput = document.getElementById("email");
  var passwordInput = document.getElementById("password");

  var emailError = document.getElementById("emailError");
  var passwordError = document.getElementById("passwordError");
  var formError = document.getElementById("formError");


  var emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  loginForm.addEventListener("submit", function (event) {

    event.preventDefault();


    emailError.textContent = "";
    passwordError.textContent = "";
    formError.textContent = "";

    var isValid = true;
    var email = emailInput.value.trim();
    var password = passwordInput.value;


    if (email === "") {
      emailError.textContent = "Email is required.";
      isValid = false;
    } else if (!emailPattern.test(email)) {
      emailError.textContent = "Enter a valid email address.";
      isValid = false;
    }

    if (password === "") {
      passwordError.textContent = "Password is required.";
      isValid = false;
    }


    if (!isValid) {
      return;
    }


    var users = JSON.parse(localStorage.getItem("quickbite_users")) || [];

    var matchedUser = null;
    for (var i = 0; i < users.length; i++) {
      if (users[i].email.toLowerCase() === email.toLowerCase() && users[i].password === password) {
        matchedUser = users[i];
        break;
      }
    }

    // Integration (QB-DEV-009): restaurant managers apply first and log in here.
    // Only an Approved application opens the Restaurant Manager pages (FR-02, BR-02).
    if (!matchedUser && typeof qbFindApplicationByEmail === "function") {
      var application = qbFindApplicationByEmail(email);

      if (application && application.password === password) {
        if (application.status === "Approved") {
          localStorage.setItem("quickbite_loggedInManager", application.email.toLowerCase());
          window.location.href = "../restaurant/manager-dashboard.html";
        } else if (application.status === "Rejected") {
          formError.textContent = "Your restaurant application was rejected. Reason: " + application.rejectionReason;
        } else {
          formError.textContent = "Your restaurant application for " + application.restaurantName +
            " is still Pending. You can log in after an administrator approves it.";
        }
        return;
      }
    }

    if (!matchedUser) {
      formError.textContent = "Invalid email or password.";
      return;
    }

    localStorage.setItem("quickbite_loggedInUser", email);

    window.location.href = "../customer/restaurant-discovery.html";
  });
});
