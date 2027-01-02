<?php
declare(strict_types=1);

// Cross-site request forgery protection.
// Each session has one secret token. GET /api/session gives it to our own pages,
// and api.js sends it back in the X-CSRF-Token header. Another website cannot read
// the token, so it cannot make a logged-in user's browser change anything.
final class Csrf
{
    public static function token(): string
    {
        if (empty($_SESSION['csrf_token']) || !is_string($_SESSION['csrf_token'])) {
            $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
        }

        return $_SESSION['csrf_token'];
    }

    // index.php calls this for every POST, PUT and DELETE. No request is exempt.
    public static function verify(): void
    {
        $sent = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
        $expected = $_SESSION['csrf_token'] ?? '';

        // hash_equals takes the same time whether or not the strings match.
        if (!is_string($expected) || $expected === '' || !is_string($sent) || !hash_equals($expected, $sent)) {
            throw new HttpError(403, 'Your session has expired. Please refresh the page and try again.');
        }
    }

    private function __construct() {}
}
