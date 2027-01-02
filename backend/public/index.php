<?php
declare(strict_types=1);

// Single entry point for every /api/ request.

// Never print PHP errors into a response: they would show file paths and SQL.
// They still go to the PHP error log.
ini_set('display_errors', '0');

// Turn warnings and notices into exceptions, so they end as a plain 500 below
// instead of half-finished output.
set_error_handler(static function (int $severity, string $message, string $file, int $line): bool {
    if (!(error_reporting() & $severity)) {
        return false;
    }
    throw new ErrorException($message, 0, $severity, $file, $line);
});

// A fatal error (for example a syntax error in a controller) cannot be caught,
// so send the same plain 500 when the script ends.
register_shutdown_function(static function (): void {
    $error = error_get_last();
    if ($error !== null && in_array($error['type'], [E_ERROR, E_PARSE, E_CORE_ERROR, E_COMPILE_ERROR], true)) {
        sendServerError();
    }
});

function sendServerError(): void
{
    while (ob_get_level() > 0) {
        ob_end_clean();
    }
    if (!headers_sent()) {
        JsonResponse::send(['success' => false, 'message' => 'Internal server error.'], 500);
    }
}

require_once __DIR__ . '/../core/Database.php';
require_once __DIR__ . '/../core/JsonResponse.php';
require_once __DIR__ . '/../core/HttpError.php';
require_once __DIR__ . '/../core/Request.php';
require_once __DIR__ . '/../core/Auth.php';
require_once __DIR__ . '/../core/Csrf.php';
require_once __DIR__ . '/../core/ImageUpload.php';

ob_start();

try {
    // Session cookie: JavaScript cannot read it (HttpOnly), other sites do not send it
    // with their requests (SameSite), and it is sent only over HTTPS when HTTPS is used.
    ini_set('session.use_strict_mode', '1');
    ini_set('session.use_only_cookies', '1');
    session_name('QBSESSID');
    session_set_cookie_params([
        'lifetime' => 0,
        'path' => '/',
        'secure' => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    session_start();

    $routes = require __DIR__ . '/../routes/api.php';

    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    $path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';

    $apiPosition = strpos($path, '/api/');
    $routePath = $apiPosition !== false ? substr($path, $apiPosition) : $path;
    $routeKey = $method . ' ' . $routePath;

    if (!isset($routes[$routeKey])) {
        throw new HttpError(404, 'Route not found.');
    }

    // Every request that changes data must carry the CSRF token. No exceptions.
    if (in_array($method, ['POST', 'PUT', 'DELETE'], true)) {
        Csrf::verify();
    }

    [$controllerClass, $action] = $routes[$routeKey];
    $controller = new $controllerClass();
    $controller->$action();

    ob_end_flush();
} catch (HttpError $error) {
    // An expected error: tell the user what went wrong.
    while (ob_get_level() > 0) {
        ob_end_clean();
    }
    $payload = ['success' => false, 'message' => $error->getMessage()];
    if ($error->errors() !== []) {
        $payload['errors'] = $error->errors();
    }
    JsonResponse::send($payload, $error->status());
} catch (Throwable $exception) {
    // An unexpected error: log the details, show none of them.
    error_log($exception->__toString());
    sendServerError();
}
