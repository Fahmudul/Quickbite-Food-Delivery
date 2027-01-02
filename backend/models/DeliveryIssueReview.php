<?php
declare(strict_types=1);

// Model: the Administrator's side of delivery problem reports (SRS FR-31, BR-11, BR-19).
// Riders write the reports (DeliveryIssue). Here an Open report is either closed, and the
// delivery continues, or its order is marked Failed. Resolved reports never change again.
final class DeliveryIssueReview
{
    private const NOTES_MIN = 10;
    private const NOTES_MAX = 500;

    private const SELECT_ISSUE =
        'SELECT i.issue_id, i.order_id, i.issue_type, i.description, i.issue_status,
                i.resolution_notes, i.reported_at, i.reviewed_at,
                o.order_status, o.payment_method, o.payment_status,
                c.full_name AS customer_name, r.name AS restaurant_name,
                u.full_name AS rider_name, admin.full_name AS reviewed_by_name
         FROM delivery_issues i
         JOIN orders o ON o.order_id = i.order_id
         JOIN users c ON c.user_id = o.customer_user_id
         JOIN restaurants r ON r.restaurant_id = o.restaurant_id
         JOIN riders d ON d.rider_id = i.rider_id
         JOIN users u ON u.user_id = d.user_id
         LEFT JOIN users admin ON admin.user_id = i.reviewed_by_admin_id';

    // Every report: Open ones first, then the newest.
    public static function all(): array
    {
        $statement = Database::connection()->query(
            self::SELECT_ISSUE . " ORDER BY i.issue_status = 'Open' DESC, i.issue_id DESC"
        );

        return array_map([self::class, 'castTypes'], $statement->fetchAll());
    }

    // One report, or 404.
    public static function find(int $issueId): array
    {
        $statement = Database::connection()->prepare(self::SELECT_ISSUE . ' WHERE i.issue_id = ?');
        $statement->execute([$issueId]);
        $issue = $statement->fetch();

        if ($issue === false) {
            throw new HttpError(404, 'Delivery problem report not found.');
        }

        return self::castTypes($issue);
    }

    // Closes one Open report with a note. The order is not changed, so the delivery continues.
    public static function close(int $issueId, int $adminId, array $input): void
    {
        self::find($issueId);
        $notes = self::validateNotes($input);

        // "AND issue_status = 'Open'" checks and changes in one step, so of two
        // Administrators who click together, only the first one succeeds.
        $statement = Database::connection()->prepare(
            "UPDATE delivery_issues
             SET issue_status = 'Resolved', resolution_notes = ?, reviewed_by_admin_id = ?, reviewed_at = NOW()
             WHERE issue_id = ? AND issue_status = 'Open'"
        );
        $statement->execute([$notes, $adminId, $issueId]);

        if ($statement->rowCount() !== 1) {
            throw new HttpError(409, 'This report has already been resolved or deleted.');
        }
    }

    // Marks the report's order Failed. In one transaction: the order and the assignment
    // become Failed (so the rider is free) and every Open report of the order is Resolved.
    // Stock is not restored and the payment stays Unpaid.
    public static function fail(int $issueId, int $adminId, array $input): void
    {
        $orderId = self::find($issueId)['order_id'];
        $notes = self::validateNotes($input);

        self::inTransaction(static function (PDO $db) use ($issueId, $orderId, $adminId, $notes): void {
            // Lock in the team's order: orders, rider_assignments, delivery_issues.
            $statement = $db->prepare('SELECT order_status FROM orders WHERE order_id = ? FOR UPDATE');
            $statement->execute([$orderId]);
            $status = $statement->fetchColumn();

            if ($status !== 'Picked Up') {
                throw new HttpError(409, "This order is {$status}. Only a Picked Up order can be marked Failed.");
            }

            $statement = $db->prepare(
                "UPDATE rider_assignments SET assignment_status = 'Failed'
                 WHERE order_id = ? AND assignment_status = 'Picked Up'"
            );
            $statement->execute([$orderId]);

            if ($statement->rowCount() !== 1) {
                throw new HttpError(409, 'This order has no active delivery to mark as Failed.');
            }

            $statement = $db->prepare('SELECT issue_status FROM delivery_issues WHERE issue_id = ? FOR UPDATE');
            $statement->execute([$issueId]);

            if ($statement->fetchColumn() !== 'Open') {
                throw new HttpError(409, 'This report has already been resolved or deleted.');
            }

            $statement = $db->prepare("UPDATE orders SET order_status = 'Failed' WHERE order_id = ?");
            $statement->execute([$orderId]);

            $statement = $db->prepare(
                "UPDATE delivery_issues
                 SET issue_status = 'Resolved', resolution_notes = ?, reviewed_by_admin_id = ?, reviewed_at = NOW()
                 WHERE order_id = ? AND issue_status = 'Open'"
            );
            $statement->execute([$notes, $adminId, $orderId]);
        });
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

    // Returns the clean note or reason, or stops with 422. Same rules as the page.
    private static function validateNotes(array $input): string
    {
        $value = $input['resolution_notes'] ?? '';
        $notes = is_string($value) ? trim($value) : '';
        $error = '';

        if ($notes === '') {
            $error = 'Please enter the resolution note.';
        } elseif (mb_strlen($notes) < self::NOTES_MIN) {
            $error = 'Please enter at least ' . self::NOTES_MIN . ' characters.';
        } elseif (mb_strlen($notes) > self::NOTES_MAX) {
            $error = 'The resolution note cannot exceed ' . self::NOTES_MAX . ' characters.';
        }

        if ($error !== '') {
            throw new HttpError(422, 'Please check the form.', ['resolution_notes' => $error]);
        }

        return $notes;
    }

    private static function castTypes(array $issue): array
    {
        $issue['issue_id'] = (int) $issue['issue_id'];
        $issue['order_id'] = (int) $issue['order_id'];

        return $issue;
    }

    private function __construct() {}
}
