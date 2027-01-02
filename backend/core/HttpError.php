<?php
declare(strict_types=1);

// An error we expect, such as "not logged in" or "wrong status".
// Throw it anywhere: index.php catches it and sends
// {"success": false, "message": "...", "errors": {...}} with the given HTTP status.
//
//   throw new HttpError(409, 'This audit can no longer be changed.');
//   throw new HttpError(422, 'Please check the form.', ['title' => 'Title is required.']);
final class HttpError extends RuntimeException
{
    private int $status;
    private array $errors;

    public function __construct(int $status, string $message, array $errors = [])
    {
        parent::__construct($message);
        $this->status = $status;
        $this->errors = $errors;
    }

    public function status(): int
    {
        return $this->status;
    }

    // Form field errors, for example ['email' => 'Email is required.']
    public function errors(): array
    {
        return $this->errors;
    }
}
