<?php
declare(strict_types=1);

// Model: audit schedules (SRS FR-34 to FR-39, BR-16 to BR-18).
// All SQL and rules for audits live here. No JSON, no HTML.
//
// Every query includes auditor_user_id = ?, so an auditor only sees and changes
// their own audits. Changes also include audit_status = 'Scheduled', so a
// Completed or Cancelled audit can never be edited, deleted or reopened (BR-17).
// Closing an audit writes only to audit_schedules: the restaurant's status,
// menu and orders are never touched (BR-18).
final class AuditSchedule
{
    public const TYPES = ['Hygiene & Food Safety', 'Menu & Pricing', 'Service Quality', 'Documents & Compliance'];
    public const STATUSES = ['Scheduled', 'Completed', 'Cancelled'];
    public const RESULTS = ['Pass', 'Needs Improvement', 'Fail'];

    private const SELECT_AUDIT =
        'SELECT a.audit_id, a.restaurant_id, r.name AS restaurant_name, a.title, a.audit_type,
                a.scheduled_at, a.notes, a.audit_status, a.audit_result, a.remarks,
                a.cancellation_reason, a.completed_at, a.created_at
         FROM audit_schedules a
         JOIN restaurants r ON r.restaurant_id = a.restaurant_id';

    // The auditor's audits, soonest first. Both filters are optional (FR-35).
    public static function listForAuditor(int $auditorId, ?string $status, ?int $restaurantId): array
    {
        $sql = self::SELECT_AUDIT . ' WHERE a.auditor_user_id = ?';
        $params = [$auditorId];

        if ($status !== null) {
            $sql .= ' AND a.audit_status = ?';
            $params[] = $status;
        }

        if ($restaurantId !== null) {
            $sql .= ' AND a.restaurant_id = ?';
            $params[] = $restaurantId;
        }

        $sql .= ' ORDER BY a.scheduled_at ASC, a.audit_id ASC';

        $statement = Database::connection()->prepare($sql);
        $statement->execute($params);

        return array_map([self::class, 'castTypes'], $statement->fetchAll());
    }

    // One audit of this auditor, or 404 (also when it belongs to someone else).
    public static function findForAuditor(int $auditId, int $auditorId): array
    {
        $statement = Database::connection()->prepare(self::SELECT_AUDIT . ' WHERE a.audit_id = ? AND a.auditor_user_id = ?');
        $statement->execute([$auditId, $auditorId]);
        $audit = $statement->fetch();

        if ($audit === false) {
            throw new HttpError(404, 'Audit not found.');
        }

        return self::castTypes($audit);
    }

    // Creates a Scheduled audit and returns its ID (FR-34).
    public static function create(int $auditorId, array $input): int
    {
        $data = self::validate($input);

        $statement = Database::connection()->prepare(
            'INSERT INTO audit_schedules (auditor_user_id, restaurant_id, title, audit_type, scheduled_at, notes)
             VALUES (?, ?, ?, ?, ?, ?)'
        );
        $statement->execute([
            $auditorId, $data['restaurant_id'], $data['title'], $data['audit_type'], $data['scheduled_at'], $data['notes'],
        ]);

        return (int) Database::connection()->lastInsertId();
    }

    // Edits a Scheduled audit, with the same rules as creating it (FR-36).
    public static function update(int $auditId, int $auditorId, array $input): void
    {
        $data = self::validate($input);

        $statement = Database::connection()->prepare(
            "UPDATE audit_schedules
             SET restaurant_id = ?, title = ?, audit_type = ?, scheduled_at = ?, notes = ?
             WHERE audit_id = ? AND auditor_user_id = ? AND audit_status = 'Scheduled'"
        );
        $statement->execute([
            $data['restaurant_id'], $data['title'], $data['audit_type'], $data['scheduled_at'], $data['notes'],
            $auditId, $auditorId,
        ]);

        if ($statement->rowCount() === 0) {
            // Nothing changed: either the values were the same, or the audit is
            // missing, someone else's, or no longer Scheduled.
            self::requireScheduled($auditId, $auditorId);
        }
    }

    // Deletes a Scheduled audit (FR-37).
    public static function delete(int $auditId, int $auditorId): void
    {
        $statement = Database::connection()->prepare(
            "DELETE FROM audit_schedules
             WHERE audit_id = ? AND auditor_user_id = ? AND audit_status = 'Scheduled'"
        );
        $statement->execute([$auditId, $auditorId]);

        if ($statement->rowCount() === 0) {
            self::requireScheduled($auditId, $auditorId);
        }
    }

    // Scheduled -> Completed with a result and remarks (FR-38).
    public static function complete(int $auditId, int $auditorId, array $input): void
    {
        $errors = [];

        $result = $input['audit_result'] ?? null;
        if (!is_string($result) || !in_array($result, self::RESULTS, true)) {
            $errors['audit_result'] = 'Choose a result.';
        }

        $remarks = is_string($input['remarks'] ?? null) ? trim($input['remarks']) : '';
        if ($remarks === '') {
            $errors['remarks'] = 'Remarks are required.';
        } elseif (mb_strlen($remarks) > 2000) {
            $errors['remarks'] = 'Remarks must be 2000 characters or fewer.';
        }

        if ($errors !== []) {
            throw new HttpError(422, 'Please check the highlighted fields.', $errors);
        }

        $statement = Database::connection()->prepare(
            "UPDATE audit_schedules
             SET audit_status = 'Completed', audit_result = ?, remarks = ?, completed_at = NOW()
             WHERE audit_id = ? AND auditor_user_id = ? AND audit_status = 'Scheduled'"
        );
        $statement->execute([$result, $remarks, $auditId, $auditorId]);

        // Always changes a row when it is allowed (the status changes), so 0 rows
        // means missing, someone else's, or already closed.
        if ($statement->rowCount() === 0) {
            self::requireScheduled($auditId, $auditorId);
        }
    }

    // Scheduled -> Cancelled with a reason (FR-38).
    public static function cancel(int $auditId, int $auditorId, array $input): void
    {
        $reason = is_string($input['cancellation_reason'] ?? null) ? trim($input['cancellation_reason']) : '';
        if ($reason === '') {
            throw new HttpError(422, 'Please check the highlighted fields.', ['cancellation_reason' => 'A cancellation reason is required.']);
        }
        if (mb_strlen($reason) > 500) {
            throw new HttpError(422, 'Please check the highlighted fields.', ['cancellation_reason' => 'The reason must be 500 characters or fewer.']);
        }

        $statement = Database::connection()->prepare(
            "UPDATE audit_schedules
             SET audit_status = 'Cancelled', cancellation_reason = ?
             WHERE audit_id = ? AND auditor_user_id = ? AND audit_status = 'Scheduled'"
        );
        $statement->execute([$reason, $auditId, $auditorId]);

        if ($statement->rowCount() === 0) {
            self::requireScheduled($auditId, $auditorId);
        }
    }

    // Approved restaurants (BR-16), each with this auditor's last result and
    // next Scheduled audit (FR-39). Also fills the restaurant dropdowns.
    //   last_result, last_completed_at: the most recently completed audit, or null
    //   next_audit_at: the soonest audit that is still Scheduled, or null
    public static function approvedRestaurants(int $auditorId): array
    {
        $statement = Database::connection()->prepare(
            "SELECT r.restaurant_id, r.name,
                    (SELECT a.audit_result FROM audit_schedules a
                     WHERE a.restaurant_id = r.restaurant_id AND a.auditor_user_id = ? AND a.audit_status = 'Completed'
                     ORDER BY a.completed_at DESC, a.audit_id DESC LIMIT 1) AS last_result,
                    (SELECT MAX(a.completed_at) FROM audit_schedules a
                     WHERE a.restaurant_id = r.restaurant_id AND a.auditor_user_id = ? AND a.audit_status = 'Completed') AS last_completed_at,
                    (SELECT MIN(a.scheduled_at) FROM audit_schedules a
                     WHERE a.restaurant_id = r.restaurant_id AND a.auditor_user_id = ? AND a.audit_status = 'Scheduled') AS next_audit_at
             FROM restaurants r
             WHERE r.approval_status = 'Approved'
             ORDER BY r.name ASC"
        );
        $statement->execute([$auditorId, $auditorId, $auditorId]);
        $rows = $statement->fetchAll();

        foreach ($rows as &$row) {
            $row['restaurant_id'] = (int) $row['restaurant_id'];
        }

        return $rows;
    }

    // One approved restaurant and all of this auditor's audits for it, newest
    // first (FR-39). Read-only. 404 if the restaurant is missing or not approved.
    public static function historyForRestaurant(int $restaurantId, int $auditorId): array
    {
        $statement = Database::connection()->prepare(
            "SELECT restaurant_id, name FROM restaurants WHERE restaurant_id = ? AND approval_status = 'Approved'"
        );
        $statement->execute([$restaurantId]);
        $restaurant = $statement->fetch();

        if ($restaurant === false) {
            throw new HttpError(404, 'Restaurant not found.');
        }
        $restaurant['restaurant_id'] = (int) $restaurant['restaurant_id'];

        $statement = Database::connection()->prepare(
            self::SELECT_AUDIT . ' WHERE a.restaurant_id = ? AND a.auditor_user_id = ?
             ORDER BY a.scheduled_at DESC, a.audit_id DESC'
        );
        $statement->execute([$restaurantId, $auditorId]);

        return [
            'restaurant' => $restaurant,
            'audits' => array_map([self::class, 'castTypes'], $statement->fetchAll()),
        ];
    }

    // 404 if the audit is not this auditor's, 409 if it is no longer Scheduled.
    private static function requireScheduled(int $auditId, int $auditorId): void
    {
        $audit = self::findForAuditor($auditId, $auditorId);

        if ($audit['audit_status'] !== 'Scheduled') {
            throw new HttpError(409, "This audit is {$audit['audit_status']} and can no longer be changed.");
        }
    }

    // Checks the form and returns clean values, or stops with 422 and the field errors.
    private static function validate(array $input): array
    {
        $errors = [];

        $title = is_string($input['title'] ?? null) ? trim($input['title']) : '';
        if ($title === '') {
            $errors['title'] = 'Title is required.';
        } elseif (mb_strlen($title) > 150) {
            $errors['title'] = 'Title must be 150 characters or fewer.';
        }

        $type = $input['audit_type'] ?? null;
        if (!is_string($type) || !in_array($type, self::TYPES, true)) {
            $errors['audit_type'] = 'Choose an audit type.';
        }

        $restaurantId = filter_var($input['restaurant_id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
        if ($restaurantId === false) {
            $errors['restaurant_id'] = 'Choose a restaurant.';
        } elseif (!self::isApprovedRestaurant($restaurantId)) {
            $errors['restaurant_id'] = 'Only approved restaurants can be audited.';
        }

        $scheduledAt = self::parseDateTime($input['scheduled_at'] ?? null);
        if ($scheduledAt === null) {
            $errors['scheduled_at'] = 'Enter a valid date and time.';
        } elseif (!self::isInFuture($scheduledAt)) {
            $errors['scheduled_at'] = 'The date and time must be in the future.';
        }

        $notes = $input['notes'] ?? null;
        if ($notes !== null && !is_string($notes)) {
            $errors['notes'] = 'Notes must be text.';
        } else {
            $notes = $notes === null ? null : trim($notes);
            if ($notes === '') {
                $notes = null;
            } elseif ($notes !== null && mb_strlen($notes) > 2000) {
                $errors['notes'] = 'Notes must be 2000 characters or fewer.';
            }
        }

        if ($errors !== []) {
            throw new HttpError(422, 'Please check the highlighted fields.', $errors);
        }

        return [
            'title' => $title,
            'audit_type' => $type,
            'restaurant_id' => $restaurantId,
            'scheduled_at' => $scheduledAt,
            'notes' => $notes,
        ];
    }

    private static function isApprovedRestaurant(int $restaurantId): bool
    {
        $statement = Database::connection()->prepare(
            "SELECT 1 FROM restaurants WHERE restaurant_id = ? AND approval_status = 'Approved'"
        );
        $statement->execute([$restaurantId]);

        return $statement->fetchColumn() !== false;
    }

    // MySQL's NOW(), not PHP's clock, because their time zones can differ.
    private static function isInFuture(string $dateTime): bool
    {
        $statement = Database::connection()->prepare('SELECT ? > NOW()');
        $statement->execute([$dateTime]);

        return (int) $statement->fetchColumn() === 1;
    }

    // Accepts "2027-01-12T10:00" (from <input type="datetime-local">) or "2027-01-12 10:00[:00]".
    // Returns "2027-01-12 10:00:00", or null if it is not a real date and time.
    private static function parseDateTime(mixed $value): ?string
    {
        if (!is_string($value)) {
            return null;
        }

        $value = str_replace('T', ' ', trim($value));

        foreach (['Y-m-d H:i', 'Y-m-d H:i:s'] as $format) {
            $date = DateTime::createFromFormat('!' . $format, $value);
            // Formatting it back catches impossible dates such as 2027-02-31.
            if ($date !== false && $date->format($format) === $value) {
                return $date->format('Y-m-d H:i:s');
            }
        }

        return null;
    }

    private static function castTypes(array $audit): array
    {
        $audit['audit_id'] = (int) $audit['audit_id'];
        $audit['restaurant_id'] = (int) $audit['restaurant_id'];

        return $audit;
    }

    private function __construct() {}
}
