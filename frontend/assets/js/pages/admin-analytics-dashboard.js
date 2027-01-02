// Administrator analytics is Coming Soon (SRS section 7), so this page shows no figures.
import { requireRole } from "../core/session.js";

requireRole("Administrator").catch(() => {
  // The server could not be reached. The page holds no data, so nothing else to do.
});
