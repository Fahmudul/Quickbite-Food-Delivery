<?php
declare(strict_types=1);

// GET /api/session (public)
// Tells the page who is logged in (or null) and gives it the CSRF token.
// Visitors need the token too, because login and registration are POST requests.
class SessionController
{
    public function show(): void
    {
        JsonResponse::send([
            'success' => true,
            'data' => [
                'user' => Auth::user(),
                'csrf_token' => Csrf::token(),
            ],
        ]);
    }
}
