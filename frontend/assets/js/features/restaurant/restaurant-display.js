// Small helpers shared by the customer's restaurant list and menu pages (QB-DEV-016).

export function createElement(tag, className, text) {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text ?? "";
  return element;
}

const STATUS_CLASS = {
  "Accepting Orders": "status-badge",
  "Stopping New Orders": "status-badge status-badge-stopping",
  Closed: "status-badge status-badge-closed",
};

export function createStatusBadge(status) {
  return createElement("span", STATUS_CLASS[status] || "status-badge status-badge-closed", status);
}
