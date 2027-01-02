// AUD-01 Auditor dashboard: quick links and the audits that are still Scheduled.
import { apiRequest } from "../core/api.js";
import { requireRole } from "../core/session.js";
import { createActionLink, createAuditRow, showMessage } from "../features/audits/audit-display.js";

const rows = document.getElementById("upcomingRows");
const status = document.getElementById("upcomingStatus");
const pageMessage = document.getElementById("pageMessage");

async function loadUpcomingAudits() {
  try {
    // Every audit still waiting for a result, soonest first (the API sorts them).
    const result = await apiRequest("/audits?status=Scheduled");
    const audits = result.data;

    rows.replaceChildren();
    for (const audit of audits) {
      const { row, actions } = createAuditRow(audit);
      // The details page is built in QB-DEV-041.
      actions.append(createActionLink("View", `auditor-audit-details.html?id=${audit.audit_id}`));
      rows.append(row);
    }

    status.textContent = audits.length === 0 ? "No upcoming audits. Create a schedule to plan one." : "";
    status.hidden = audits.length > 0;
  } catch (error) {
    status.hidden = true;
    showMessage(pageMessage, "error", error.message);
  }
}

await requireRole("Auditor");
loadUpcomingAudits();
