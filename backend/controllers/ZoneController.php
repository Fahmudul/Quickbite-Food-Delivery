<?php
declare(strict_types=1);

require_once __DIR__ . '/../models/Zone.php';

// Controller: reads the request, asks the Zone model, sends JSON. No SQL.
// There is no delete: a zone is switched off instead.
class ZoneController
{
    // GET /api/zones (public)
    // An Administrator gets every zone. Everyone else gets the active ones only.
    public function index(): void
    {
        $user = Auth::user();
        $isAdmin = $user !== null && $user['role'] === 'Administrator';

        JsonResponse::send(['success' => true, 'data' => $isAdmin ? Zone::all() : Zone::active()]);
    }

    // POST /api/zones   {zone_name}
    public function store(): void
    {
        Auth::requireRole('Administrator');

        $zoneId = Zone::create(Request::json());

        JsonResponse::send(['success' => true, 'data' => Zone::find($zoneId)], 201);
    }

    // PUT /api/zones?id=2   {zone_name} or {is_active}, or both
    public function update(): void
    {
        Auth::requireRole('Administrator');
        $zoneId = Request::queryInt('id');

        Zone::update($zoneId, Request::json());

        JsonResponse::send(['success' => true, 'data' => Zone::find($zoneId)]);
    }
}
