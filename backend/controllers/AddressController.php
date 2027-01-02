<?php
declare(strict_types=1);

require_once __DIR__ . '/../models/Address.php';

// Controller: reads the request, asks the Address model, sends JSON. No SQL.
// Every method is for the Customer role only. The customer's ID always comes from
// the session, never from the request.
class AddressController
{
    // GET /api/addresses
    public function index(): void
    {
        $user = Auth::requireRole('Customer');

        JsonResponse::send(['success' => true, 'data' => Address::listForCustomer($user['user_id'])]);
    }

    // POST /api/addresses   {label, zone_id, address_line, recipient_name, phone, notes, is_default}
    public function store(): void
    {
        $user = Auth::requireRole('Customer');

        $addressId = Address::create($user['user_id'], Request::json());

        JsonResponse::send([
            'success' => true,
            'data' => Address::findForCustomer($addressId, $user['user_id']),
        ], 201);
    }

    // PUT /api/addresses?id=5   same fields as creating
    public function update(): void
    {
        $user = Auth::requireRole('Customer');
        $addressId = Request::queryInt('id');

        Address::update($addressId, $user['user_id'], Request::json());

        JsonResponse::send([
            'success' => true,
            'data' => Address::findForCustomer($addressId, $user['user_id']),
        ]);
    }

    // DELETE /api/addresses?id=5
    public function destroy(): void
    {
        $user = Auth::requireRole('Customer');

        Address::delete(Request::queryInt('id'), $user['user_id']);

        JsonResponse::send(['success' => true, 'data' => null]);
    }
}
