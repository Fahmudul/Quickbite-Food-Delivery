<?php
declare(strict_types=1);

// Reads what the browser sent.
final class Request
{
    private static ?array $jsonBody = null;

    // The JSON body of a POST, PUT or DELETE request, as an array.
    // An empty body gives []. Anything that is not a JSON object stops with 400.
    public static function json(): array
    {
        if (self::$jsonBody !== null) {
            return self::$jsonBody;
        }

        $raw = file_get_contents('php://input');

        if ($raw === false || trim($raw) === '') {
            return self::$jsonBody = [];
        }

        $data = json_decode($raw, true);

        if (!is_array($data)) {
            throw new HttpError(400, 'The request data is not valid JSON.');
        }

        return self::$jsonBody = $data;
    }

    // A positive whole number from the address, for example ?id=2.
    // Missing, zero, negative or not a number stops with 400.
    public static function queryInt(string $name): int
    {
        $value = filter_var($_GET[$name] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);

        if ($value === false) {
            throw new HttpError(400, "Missing or invalid {$name}.");
        }

        return $value;
    }

    private function __construct() {}
}
