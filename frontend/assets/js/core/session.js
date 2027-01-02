import { apiRequest } from "./api.js";

// Login page, found from this file's own address, so it works from any page folder.
const LOGIN_PAGE = new URL("../../../pages/auth/login.html", import.meta.url).href;

// Call first in a page script. Returns the logged-in user
// ({ user_id, role, full_name }) if their role is allowed.
// Otherwise it sends the visitor to the login page.
//
//   const user = await requireRole("Auditor");
//
// This only helps the user. The real protection is Auth::requireRole() in PHP.
export async function requireRole(...roles) {
  const payload = await apiRequest("/session");
  const user = payload.data.user;

  if (!user || (roles.length > 0 && !roles.includes(user.role))) {
    window.location.replace(LOGIN_PAGE);
    // Never resolves, so the rest of the page script does not run while leaving.
    return new Promise(() => {});
  }

  return user;
}
