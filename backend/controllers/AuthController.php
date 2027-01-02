<?php
declare(strict_types=1);

require_once __DIR__ . '/../models/User.php';

// Controller: registration, login and logout (QB-DEV-004). No SQL.
class AuthController
{
    // POST /api/auth/register (public)
    // {full_name, email, phone, password, confirm_password} -> a new Customer account
    public function register(): void
    {
        $data = User::validateCustomerRegistration(Request::json());
        // The role is always set here, never taken from the browser.
        $data['role'] = 'Customer';

        $userId = User::create($data);

        JsonResponse::send(['success' => true, 'data' => ['user_id' => $userId]], 201);
    }

    // POST /api/auth/login (public)   {email, password}
    public function login(): void
    {
        $input = Request::json();
        $email = is_string($input['email'] ?? null) ? trim($input['email']) : '';
        $password = is_string($input['password'] ?? null) ? $input['password'] : '';

        $errors = [];
        if ($email === '') {
            $errors['email'] = 'Email is required.';
        }
        if ($password === '') {
            $errors['password'] = 'Password is required.';
        }
        if ($errors !== []) {
            throw new HttpError(422, 'Please enter your email and password.', $errors);
        }

        $user = User::authenticate($email, $password);
        Auth::login($user);

        JsonResponse::send(['success' => true, 'data' => ['user' => $user]]);
    }

    // POST /api/auth/logout (any logged-in user)
    public function logout(): void
    {
        Auth::requireRole();
        Auth::logout();

        JsonResponse::send(['success' => true, 'data' => null]);
    }
}
