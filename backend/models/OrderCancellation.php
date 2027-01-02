<?php
declare(strict_types=1);

// Model: cancelling an order before pickup (SRS FR-24, FR-25, BR-10, BR-11).
// Once preparation has started the stock is not restored.
// Still to add: cancelling an Accepted order, by the customer or the Administrator. It must call
// Inventory::restoreOrder() in the same transaction, and that function is not in dev yet.
final class OrderCancellation
{
    private const REASON_MAX = 300;

    // The Administrator cancels a Preparing or Ready for Pickup order and must give a reason.
    // In one transaction: the order is Cancelled and its rider, if any, is released.
    // Returns the order's ID.
    public static function byAdministrator(array $input): int
    {
        $orderId = self::validateOrderId($input);
        $reason = self::validateReason($input);

        self::inTransaction(static function (PDO $db) use ($orderId, $reason): void {
            // Lock the order first: the restaurant or the rider may be changing it right now.
            $statement = $db->prepare('SELECT order_status FROM orders WHERE order_id = ? FOR UPDATE');
            $statement->execute([$orderId]);
            $status = $statement->fetchColumn();

            if ($status === false) {
                throw new HttpError(404, 'Order not found.');
            }
            if ($status === 'Accepted') {
                throw new HttpError(409, 'Cancelling before preparation starts is not available yet.');
            }
            if ($status === 'Picked Up') {
                throw new HttpError(409, 'This order is already Picked Up. Use Delivery Problems instead.');
            }
            if ($status !== 'Preparing' && $status !== 'Ready for Pickup') {
                throw new HttpError(409, "This order cannot be cancelled because it is {$status}.");
            }

            $statement = $db->prepare(
                "UPDATE orders SET order_status = 'Cancelled', cancellation_reason = ? WHERE order_id = ?"
            );
            $statement->execute([$reason, $orderId]);

            // No row changes when the order has no rider, and that is fine.
            $statement = $db->prepare(
                "UPDATE rider_assignments SET assignment_status = 'Cancelled'
                 WHERE order_id = ? AND assignment_status = 'Assigned'"
            );
            $statement->execute([$orderId]);
        });

        return $orderId;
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
            // 40001 = two requests blocked each other, and MySQL stopped this one.
            if ($exception instanceof PDOException && $exception->getCode() === '40001') {
                throw new HttpError(409, 'Someone else is changing this order. Please try again.');
            }
            throw $exception;
        }
    }

    private static function validateOrderId(array $input): int
    {
        $value = $input['order_id'] ?? null;
        $id = is_int($value) || is_string($value)
            ? filter_var($value, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]])
            : false;

        if ($id === false) {
            throw new HttpError(422, 'Please choose an order.', ['order_id' => 'Please choose an order.']);
        }

        return $id;
    }

    private static function validateReason(array $input): string
    {
        $value = $input['cancellation_reason'] ?? '';
        $reason = is_string($value) ? trim($value) : '';
        $error = '';

        if ($reason === '') {
            $error = 'Please enter the cancellation reason.';
        } elseif (mb_strlen($reason) > self::REASON_MAX) {
            $error = 'The reason cannot exceed ' . self::REASON_MAX . ' characters.';
        }

        if ($error !== '') {
            throw new HttpError(422, 'Please check the form.', ['cancellation_reason' => $error]);
        }

        return $reason;
    }

    private function __construct() {}
}
