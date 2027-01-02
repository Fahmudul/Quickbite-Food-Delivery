<?php
declare(strict_types=1);

require_once __DIR__ . '/../models/OrderCancellation.php';
require_once __DIR__ . '/../models/RiderAssignment.php';

// Controller: reads the request, asks the OrderCancellation model, sends JSON. No SQL.
class OrderCancellationController
{
    // POST /api/orders/cancel   {order_id, cancellation_reason}
    // Administrator only for now. The customer is added together with Inventory::restoreOrder().
    public function cancel(): void
    {
        Auth::requireRole('Administrator');

        $orderId = OrderCancellation::byAdministrator(Request::json());

        JsonResponse::send(['success' => true, 'data' => RiderAssignment::findOrder($orderId)]);
    }
}
