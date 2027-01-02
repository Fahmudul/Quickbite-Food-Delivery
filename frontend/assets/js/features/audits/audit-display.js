// Small display helpers shared by the Auditor pages.
// They only build elements with textContent, never innerHTML, so text from the
// database can never run as HTML.

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// Status and result words from schema.sql => chip colour in role-page.css
const CHIP_CLASSES = {
  Scheduled: "chip-yellow",
  Completed: "chip-green",
  Cancelled: "chip-red",
  Pass: "chip-green",
  "Needs Improvement": "chip-yellow",
  Fail: "chip-red",
};

// "2027-01-12 10:00:00" => "12 Jan 2027, 10:00 AM"
export function formatDateTime(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/.exec(value || "");
  if (!match) {
    return value || "";
  }
  const [, year, month, day, hour, minute] = match;
  const hours = Number(hour);
  const suffix = hours < 12 ? "AM" : "PM";
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${Number(day)} ${MONTHS[Number(month) - 1]} ${year}, ${hour12}:${minute} ${suffix}`;
}

// "2027-01-12 10:00:00" => "2027-01-12T10:00" for <input type="datetime-local">
export function toDateTimeInputValue(value) {
  return (value || "").replace(" ", "T").slice(0, 16);
}

// <span class="chip chip-yellow">Scheduled</span>
export function createChip(word) {
  const chip = document.createElement("span");
  chip.className = `chip ${CHIP_CLASSES[word] || "chip-grey"}`;
  chip.textContent = word;
  return chip;
}

// Shortcut for an element with a class and text.
export function createElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) {
    element.className = className;
  }
  if (text !== undefined && text !== null) {
    element.textContent = text;
  }
  return element;
}

// A message box from role-page.css: type is "success", "error" or "info".
export function showMessage(box, type, text) {
  box.className = `message-box message-${type}`;
  box.textContent = text;
  box.hidden = false;
}

export function hideMessage(box) {
  box.hidden = true;
  box.textContent = "";
}

// One row of the audits table (AUD-01 and AUD-02): title + type, restaurant,
// date and time, status chip, and an actions cell the caller fills in.
export function createAuditRow(audit) {
  const row = createElement("div", "table-row audit-grid");

  const auditCell = createElement("div");
  auditCell.append(
    createElement("div", "cell-strong audit-title", audit.title),
    createElement("div", "cell-muted audit-type", audit.audit_type)
  );

  const statusCell = createElement("div");
  statusCell.append(createChip(audit.audit_status));

  const actions = createElement("div", "cell-actions audit-actions");

  row.append(
    auditCell,
    createElement("div", "cell-muted", audit.restaurant_name),
    createElement("div", "cell-muted", formatDateTime(audit.scheduled_at)),
    statusCell,
    actions
  );

  return { row, actions };
}

// A link styled like the red text actions in the Figma tables.
export function createActionLink(text, href) {
  const link = createElement("a", "audit-action", text);
  link.href = href;
  return link;
}

export function createActionButton(text) {
  const button = createElement("button", "audit-action audit-action-button", text);
  button.type = "button";
  return button;
}
