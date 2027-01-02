<?php
declare(strict_types=1);

// Model: user accounts (SRS FR-01, FR-02, FR-04, NFR-01).
// Passwords are stored only as password_hash() values and never returned.
final class User
{
    // A real hash of a random password. Used when the email is unknown, so a wrong
    // email takes as long to check as a wrong password and does not reveal
    // which emails have accounts.
    private const DUMMY_HASH = '$2y$10$VgC0jnWmO0OhEeZ2RvOlUONks364kg3pd81GPpIYvul5JOgYpp6Ai';

    // Creates an account and returns its user_id. 409 if the email is already used.
    // $data: role, full_name, email, password, phone (optional).
    // It starts no transaction of its own, so it runs inside the caller's
    // (for example a restaurant application that creates the user and the restaurant together).
    public static function create(array $data): int
    {
        $email = strtolower(trim($data['email']));

        if (self::emailExists($email)) {
            throw new HttpError(409, 'An account with this email already exists.', ['email' => 'An account with this email already exists.']);
        }

        $statement = Database::connection()->prepare(
            'INSERT INTO users (role, full_name, email, password_hash, phone) VALUES (?, ?, ?, ?, ?)'
        );

        try {
            $statement->execute([
                $data['role'],
                trim($data['full_name']),
                $email,
                password_hash($data['password'], PASSWORD_DEFAULT),
                $data['phone'] ?? null,
            ]);
        } catch (PDOException $exception) {
            // Two sign-ups with the same email at the same moment: the UNIQUE key stops the second.
            if ($exception->getCode() === '23000') {
                throw new HttpError(409, 'An account with this email already exists.', ['email' => 'An account with this email already exists.']);
            }
            throw $exception;
        }

        return (int) Database::connection()->lastInsertId();
    }

    // Checks the customer registration form (FR-01) and returns clean values,
    // or stops with 422 and the field errors. Same rules as the page.
    public static function validateCustomerRegistration(array $input): array
    {
        $errors = [];

        $fullName = is_string($input['full_name'] ?? null) ? trim($input['full_name']) : '';
        if ($fullName === '') {
            $errors['full_name'] = 'Full name is required.';
        } elseif (mb_strlen($fullName) > 100) {
            $errors['full_name'] = 'Full name must be 100 characters or fewer.';
        }

        $email = is_string($input['email'] ?? null) ? strtolower(trim($input['email'])) : '';
        if ($email === '') {
            $errors['email'] = 'Email is required.';
        } elseif (filter_var($email, FILTER_VALIDATE_EMAIL) === false || strlen($email) > 190) {
            $errors['email'] = 'Enter a valid email address.';
        }

        $phone = is_string($input['phone'] ?? null) ? trim($input['phone']) : '';
        if ($phone === '') {
            $errors['phone'] = 'Phone number is required.';
        } elseif (preg_match('/^01[0-9]{9}$/', $phone) !== 1) {
            $errors['phone'] = 'Enter an 11-digit number starting with 01.';
        }

        $password = is_string($input['password'] ?? null) ? $input['password'] : '';
        if ($password === '') {
            $errors['password'] = 'Password is required.';
        } elseif (strlen($password) < 6) {
            $errors['password'] = 'Password must be at least 6 characters.';
        } elseif (strlen($password) > 72) {
            // password_hash() ignores everything after 72 bytes, so refuse longer ones.
            $errors['password'] = 'Password must be 72 characters or fewer.';
        }

        $confirm = is_string($input['confirm_password'] ?? null) ? $input['confirm_password'] : '';
        if ($confirm === '') {
            $errors['confirm_password'] = 'Please confirm your password.';
        } elseif ($password !== '' && !hash_equals($password, $confirm)) {
            $errors['confirm_password'] = 'Passwords do not match.';
        }

        if ($errors !== []) {
            throw new HttpError(422, 'Please check the highlighted fields.', $errors);
        }

        return ['full_name' => $fullName, 'email' => $email, 'phone' => $phone, 'password' => $password];
    }

    // Returns the user (user_id, role, full_name) if the email and password match
    // an Active account that may log in. Otherwise stops with a safe message:
    //   401 wrong email or password (never says which one)
    //   403 disabled account, or a Pending/Rejected restaurant or rider application (FR-02)
    public static function authenticate(string $email, string $password): array
    {
        $statement = Database::connection()->prepare(
            'SELECT user_id, role, full_name, password_hash, account_status FROM users WHERE email = ?'
        );
        $statement->execute([strtolower(trim($email))]);
        $user = $statement->fetch();

        $hash = $user === false ? self::DUMMY_HASH : $user['password_hash'];

        if (!password_verify($password, $hash) || $user === false) {
            throw new HttpError(401, 'Invalid email or password.');
        }

        // Only after the password is right do we say anything about the account.
        if ($user['account_status'] !== 'Active') {
            throw new HttpError(403, 'This account has been disabled.');
        }

        if ($user['role'] === 'Restaurant Manager') {
            self::requireApproved('restaurants', 'manager_user_id', (int) $user['user_id'], 'restaurant');
        } elseif ($user['role'] === 'Delivery Rider') {
            self::requireApproved('riders', 'user_id', (int) $user['user_id'], 'rider');
        }

        if (password_needs_rehash($user['password_hash'], PASSWORD_DEFAULT)) {
            $update = Database::connection()->prepare('UPDATE users SET password_hash = ? WHERE user_id = ?');
            $update->execute([password_hash($password, PASSWORD_DEFAULT), $user['user_id']]);
        }

        return [
            'user_id' => (int) $user['user_id'],
            'role' => $user['role'],
            'full_name' => $user['full_name'],
        ];
    }

    private static function emailExists(string $email): bool
    {
        $statement = Database::connection()->prepare('SELECT 1 FROM users WHERE email = ?');
        $statement->execute([$email]);

        return $statement->fetchColumn() !== false;
    }

    // A restaurant manager or rider may log in only once their application is Approved.
    // $table and $column come from the code above, never from the browser.
    private static function requireApproved(string $table, string $column, int $userId, string $kind): void
    {
        $statement = Database::connection()->prepare(
            "SELECT approval_status, rejection_reason FROM {$table} WHERE {$column} = ?"
        );
        $statement->execute([$userId]);
        $application = $statement->fetch();

        if ($application === false) {
            throw new HttpError(403, "No {$kind} application was found for this account.");
        }

        if ($application['approval_status'] === 'Pending') {
            throw new HttpError(403, "Your {$kind} application is still Pending. You can log in after an administrator approves it.");
        }

        if ($application['approval_status'] === 'Rejected') {
            throw new HttpError(403, "Your {$kind} application was rejected. Reason: {$application['rejection_reason']}");
        }
    }

    private function __construct() {}
}
