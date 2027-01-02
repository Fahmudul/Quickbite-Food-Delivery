<?php
declare(strict_types=1);

require_once __DIR__ . '/../models/PlatformSettings.php';

// Controller: reads the request, asks the PlatformSettings model, sends JSON. No SQL.
// Administrator only. Customers see the fee at checkout.
class PlatformSettingsController
{
    // GET /api/settings/delivery-fee
    public function show(): void
    {
        Auth::requireRole('Administrator');

        JsonResponse::send(['success' => true, 'data' => PlatformSettings::get()]);
    }

    // PUT /api/settings/delivery-fee   {fixed_delivery_fee}
    public function update(): void
    {
        $user = Auth::requireRole('Administrator');

        PlatformSettings::updateDeliveryFee($user['user_id'], Request::json());

        JsonResponse::send(['success' => true, 'data' => PlatformSettings::get()]);
    }
}
