/*
 * ADMIN-02 Restaurant Applications (QB-DEV-009, SRS FR-03).
 * Lists restaurant-manager applications. Pending ones are shown first by default.
 * Sidebar navigation is built by assets/js/core/navigation.js.
 */
var applicationRows = document.getElementById("applicationRows");
var applicationList = document.getElementById("applicationList");
var emptyMessage = document.getElementById("emptyMessage");
var filterButtons = document.querySelectorAll(".filter-btn");

var currentFilter = "Pending";

function buildRow(application) {
  var row = qbMakeElement("div", "table-row applications-grid");

  row.appendChild(qbMakeElement("span", "cell-strong", application.restaurantName));
  row.appendChild(qbMakeElement("span", "cell-muted", application.managerName));
  row.appendChild(qbMakeElement("span", "cell-muted", application.date));

  var statusCell = document.createElement("span");
  statusCell.appendChild(qbMakeElement("span", qbStatusChipClass(application.status), application.status));
  row.appendChild(statusCell);

  var reviewLink = qbMakeElement("a", "review-link", application.status === "Pending" ? "Review" : "View");
  reviewLink.href = "admin-restaurant-review.html?id=" + encodeURIComponent(application.id);
  row.appendChild(reviewLink);

  return row;
}

function showApplications() {
  var applications = qbGetRestaurantApplications().filter(function (application) {
    return currentFilter === "All" || application.status === currentFilter;
  });

  applicationRows.innerHTML = "";

  if (applications.length === 0) {
    applicationList.classList.add("hidden");
    emptyMessage.classList.remove("hidden");
    return;
  }

  applicationList.classList.remove("hidden");
  emptyMessage.classList.add("hidden");

  for (var i = 0; i < applications.length; i++) {
    applicationRows.appendChild(buildRow(applications[i]));
  }
}

for (var i = 0; i < filterButtons.length; i++) {
  filterButtons[i].addEventListener("click", function (event) {
    currentFilter = event.currentTarget.getAttribute("data-filter");
    for (var j = 0; j < filterButtons.length; j++) {
      filterButtons[j].classList.toggle("active", filterButtons[j] === event.currentTarget);
    }
    showApplications();
  });
}

showApplications();
