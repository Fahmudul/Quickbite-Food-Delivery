<?php
declare(strict_types=1);

require_once __DIR__ . '/../models/RiderAssignment.php';

// Controller: reads the request, asks the RiderAssignment model, sends JSON. No SQL.
// Every method is for the Administrator only.
class RiderAssignmentController
{
    // GET /api/admin/orders         orders that are not finished yet
    // GET /api/admin/orders?id=5    one order in any status, with its items
    public function orders(): void
    {
        Auth::requireRole('Administrator');

        $data = isset($_GET['id'])
            ? RiderAssignment::findOrder(Request::queryInt('id'))
            : RiderAssignment::activeOrders();

        JsonResponse::send(['success' => true, 'data' => $data]);
    }

    // GET /api/admin/available-riders
    public function availableRiders(): void
    {
        Auth::requireRole('Administrator');

        JsonResponse::send(['success' => true, 'data' => RiderAssignment::availableRiders()]);
    }

    // POST /api/assignments   {order_id, rider_id}   assigns a rider, or changes the rider
    public function store(): void
    {
        $user = Auth::requireRole('Administrator');

        $orderId = RiderAssignment::assign($user['user_id'], Request::json());

        JsonResponse::send(['success' => true, 'data' => RiderAssignment::findOrder($orderId)], 201);
    }

    // DELETE /api/assignments?id=7   id is the assignment_id
    public function destroy(): void
    {
        Auth::requireRole('Administrator');

        $orderId = RiderAssignment::unassign(Request::queryInt('id'));

        JsonResponse::send(['success' => true, 'data' => RiderAssignment::findOrder($orderId)]);
    }
}
