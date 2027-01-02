// Refunds are Coming Soon (SRS section 7). All four refund pages use this script.
import { requireRole } from "../core/session.js";

requireRole("Administrator").catch(() => {
  // The server could not be reached. The page holds no data, so nothing else to do.
});
