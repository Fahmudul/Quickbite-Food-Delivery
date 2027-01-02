<?php
declare(strict_types=1);

// Login state. The session only stores the user's ID; everything else is read
// from the database on each request, so a Disabled account stops working at once.
final class Auth
{
    // false = not read from the database yet in this request
    private static array|null|false $currentUser = false;

    // Call after the password has been checked. $user must contain user_id.
    public static function login(array $user): void
    {
        // A new session ID stops an attacker from reusing an ID they planted before login.
        session_regenerate_id(true);
        $_SESSION['user_id'] = (int) $user['user_id'];
        self::$currentUser = false;
    }

    public static function logout(): void
    {
        $_SESSION = [];

        if (ini_get('session.use_cookies')) {
            $params = session_get_cookie_params();
            setcookie(session_name(), '', [
                'expires' => time() - 3600,
                'path' => $params['path'],
                'domain' => $params['domain'],
                'secure' => $params['secure'],
                'httponly' => $params['httponly'],
                'samesite' => $params['samesite'],
            ]);
        }

        session_destroy();
        self::$currentUser = null;
    }

    // ['user_id' => ..., 'role' => ..., 'full_name' => ...] or null if not logged in.
    public static function user(): ?array
    {
        if (self::$currentUser !== false) {
            return self::$currentUser;
        }

        $userId = $_SESSION['user_id'] ?? null;

        if (!is_int($userId)) {
            return self::$currentUser = null;
        }

        $statement = Database::connection()->prepare(
            "SELECT user_id, role, full_name
             FROM users
             WHERE user_id = ? AND account_status = 'Active'"
        );
        $statement->execute([$userId]);
        $user = $statement->fetch();

        if ($user === false) {
            // The account was disabled or removed: end the login.
            unset($_SESSION['user_id']);
            return self::$currentUser = null;
        }

        $user['user_id'] = (int) $user['user_id'];

        return self::$currentUser = $user;
    }

    // Returns the logged-in user if their role is one of $roles.
    // Not logged in: 401. Wrong role: 403.
    //   $user = Auth::requireRole('Auditor');
    //   $user = Auth::requireRole('Customer', 'Administrator');
    public static function requireRole(string ...$roles): array
    {
        $user = self::user();

        if ($user === null) {
            throw new HttpError(401, 'Please log in to continue.');
        }

        if ($roles !== [] && !in_array($user['role'], $roles, true)) {
            throw new HttpError(403, 'You do not have permission to do this.');
        }

        return $user;
    }

    private function __construct() {}
}
