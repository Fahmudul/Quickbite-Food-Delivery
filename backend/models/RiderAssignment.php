<?php
declare(strict_types=1);

// Model: the Administrator's orders list and rider assignment (SRS FR-29, BR-12).
//
// An assignment is active while it is Assigned or Picked Up. MySQL fills in
// active_rider_id and active_order_id for active rows only, and both are UNIQUE.
// So a rider or an order can never have two active assignments, even when two
// Administrators click at the same moment. This code only reads those two columns.
final class RiderAssignment
{
    // A rider can be assigned, changed or removed only before pickup.
    private const BEFORE_PICKUP = ['Accepted', 'Preparing', 'Ready for Pickup'];

    // The rider shown for an order. Replaced and Cancelled assignments are history.
    private const SELECT_ORDER =
        "SELECT o.order_id, o.order_status, o.payment_method, o.payment_status,
                o.subtotal_amount, o.delivery_fee, o.total_amount, o.address_snapshot,
                o.cancellation_reason, o.created_at,
                c.full_name AS customer_name, r.name AS restaurant_name,
                a.assignment_id, a.assignment_status, a.rider_id, u.full_name AS rider_name
         FROM orders o
         JOIN users c ON c.user_id = o.customer_user_id
         JOIN restaurants r ON r.restaurant_id = o.restaurant_id
         LEFT JOIN rider_assignments a ON a.order_id = o.order_id
              AND a.assignment_status IN ('Assigned', 'Picked Up', 'Delivered', 'Failed')
         LEFT JOIN riders d ON d.rider_id = a.rider_id
         LEFT JOIN users u ON u.user_id = d.user_id";

    // Orders that are not finished yet, oldest first.
    public static function activeOrders(): array
    {
        $statement = Database::connection()->query(
            self::SELECT_ORDER . "
             WHERE o.order_status IN ('Accepted', 'Preparing', 'Ready for Pickup', 'Picked Up')
             ORDER BY o.order_id"
        );

        return array_map([self::class, 'castTypes'], $statement->fetchAll());
    }

    // One order in any status, with its items, or 404.
    public static function findOrder(int $orderId): array
    {
        $statement = Database::connection()->prepare(self::SELECT_ORDER . ' WHERE o.order_id = ?');
        $statement->execute([$orderId]);
        $order = $statement->fetch();

        if ($order === false) {
            throw new HttpError(404, 'Order not found.');
        }

        $statement = Database::connection()->prepare(
            'SELECT item_name_snapshot, quantity, unit_price_snapshot, special_instructions
             FROM order_items WHERE order_id = ? ORDER BY order_item_id'
        );
        $statement->execute([$orderId]);

        $order = self::castTypes($order);
        $order['items'] = $statement->fetchAll();

        return $order;
    }

    // Riders who can take an order now: approved, Online and without an active delivery.
    public static function availableRiders(): array
    {
        $statement = Database::connection()->query(
            "SELECT d.rider_id, u.full_name, d.vehicle_type
             FROM riders d
             JOIN users u ON u.user_id = d.user_id
             LEFT JOIN rider_assignments a ON a.active_rider_id = d.rider_id
             WHERE d.approval_status = 'Approved' AND d.availability_status = 'Online'
               AND u.account_status = 'Active' AND a.assignment_id IS NULL
             ORDER BY u.full_name, d.rider_id"
        );

        return $statement->fetchAll();
    }

    // Gives the order a rider. If it already has one, that assignment becomes Replaced.
    public static function assign(int $adminId, array $input): int
    {
        $orderId = self::validateId($input, 'order_id', 'Choose an order.');
        $riderId = self::validateId($input, 'rider_id', 'Please select an available rider.');

        self::inTransaction(static function (PDO $db) use ($adminId, $orderId, $riderId): void {
            self::lockOrderBeforePickup($db, $orderId);
            $current = self::activeAssignment($db, $orderId);

            if ($current !== null && (int) $current['rider_id'] === $riderId) {
                throw new HttpError(409, 'This rider is already assigned to this order.');
            }

            self::requireAvailable($db, $riderId);

            if ($current !== null) {
                self::endAssignment($db, (int) $current['assignment_id'], 'Replaced');
            }

            $statement = $db->prepare(
                'INSERT INTO rider_assignments (order_id, rider_id, assigned_by_admin_id) VALUES (?, ?, ?)'
            );
            $statement->execute([$orderId, $riderId, $adminId]);
        });

        return $orderId;
    }

    // Removes the rider from the order. The assignment becomes Cancelled and the rider is free.
    // Returns the order's ID.
    public static function unassign(int $assignmentId): int
    {
        $statement = Database::connection()->prepare('SELECT order_id FROM rider_assignments WHERE assignment_id = ?');
        $statement->execute([$assignmentId]);
        $orderId = $statement->fetchColumn();

        if ($orderId === false) {
            throw new HttpError(404, 'Rider assignment not found.');
        }

        self::inTransaction(static function (PDO $db) use ($assignmentId, $orderId): void {
            self::lockOrderBeforePickup($db, (int) $orderId);
            self::endAssignment($db, $assignmentId, 'Cancelled');
        });

        return (int) $orderId;
    }

    // Locks the order, so nobody can cancel it, pick it up or change its rider
    // until this transaction ends. Then checks that it is still before pickup.
    private static function lockOrderBeforePickup(PDO $db, int $orderId): void
    {
        $statement = $db->prepare('SELECT order_status FROM orders WHERE order_id = ? FOR UPDATE');
        $statement->execute([$orderId]);
        $status = $statement->fetchColumn();

        if ($status === false) {
            throw new HttpError(404, 'Order not found.');
        }

        if (!in_array($status, self::BEFORE_PICKUP, true)) {
            throw new HttpError(409, "The rider cannot be changed because this order is {$status}.");
        }
    }

    private static function activeAssignment(PDO $db, int $orderId): ?array
    {
        $statement = $db->prepare('SELECT assignment_id, rider_id FROM rider_assignments WHERE active_order_id = ?');
        $statement->execute([$orderId]);

        return $statement->fetch() ?: null;
    }

    // Ends an assignment that is still Assigned. 409 if it has already changed.
    private static function endAssignment(PDO $db, int $assignmentId, string $newStatus): void
    {
        $statement = $db->prepare(
            "UPDATE rider_assignments SET assignment_status = ?
             WHERE assignment_id = ? AND assignment_status = 'Assigned'"
        );
        $statement->execute([$newStatus, $assignmentId]);

        if ($statement->rowCount() !== 1) {
            throw new HttpError(409, 'This rider assignment has already changed. Please check the order again.');
        }
    }

    // Stops with 409 unless the rider is approved, Online and free.
    // The rider row is locked, so the rider cannot go Offline halfway through.
    private static function requireAvailable(PDO $db, int $riderId): void
    {
        $statement = $db->prepare(
            'SELECT d.approval_status, d.availability_status, u.account_status
             FROM riders d JOIN users u ON u.user_id = d.user_id
             WHERE d.rider_id = ? FOR UPDATE'
        );
        $statement->execute([$riderId]);
        $rider = $statement->fetch();

        if ($rider === false) {
            throw new HttpError(404, 'Rider not found.');
        }

        if ($rider['approval_status'] !== 'Approved' || $rider['account_status'] !== 'Active') {
            throw new HttpError(409, 'Only approved riders can be assigned.');
        }

        if ($rider['availability_status'] !== 'Online') {
            throw new HttpError(409, 'This rider is Offline. Choose another rider.');
        }

        $statement = $db->prepare('SELECT 1 FROM rider_assignments WHERE active_rider_id = ?');
        $statement->execute([$riderId]);

        if ($statement->fetchColumn() !== false) {
            throw new HttpError(409, 'This rider already has an active delivery.');
        }
    }

    // Everything in $work is saved together, or nothing is.
    private static function inTransaction(callable $work): void
    {
        $db = Database::connection();
        $db->beginTransaction();

        try {
            $work($db);
            $db->commit();
        } catch (Throwable $exception) {
            if ($db->inTransaction()) {
                $db->rollBack();
            }
            if ($exception instanceof PDOException) {
                // 23000 = a UNIQUE column refused a second active assignment.
                if ($exception->getCode() === '23000') {
                    throw new HttpError(409, 'This rider or order has just received another assignment. Please try again.');
                }
                // 40001 = two requests blocked each other, and MySQL stopped this one.
                if ($exception->getCode() === '40001') {
                    throw new HttpError(409, 'Someone else is changing this order. Please try again.');
                }
            }
            throw $exception;
        }
    }

    private static function validateId(array $input, string $name, string $message): int
    {
        $value = $input[$name] ?? null;
        $id = is_int($value) || is_string($value)
            ? filter_var($value, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]])
            : false;

        if ($id === false) {
            throw new HttpError(422, $message, [$name => $message]);
        }

        return $id;
    }

    private static function castTypes(array $order): array
    {
        $order['order_id'] = (int) $order['order_id'];
        $order['assignment_id'] = $order['assignment_id'] === null ? null : (int) $order['assignment_id'];
        $order['rider_id'] = $order['rider_id'] === null ? null : (int) $order['rider_id'];

        return $order;
    }

    private function __construct() {}
}
