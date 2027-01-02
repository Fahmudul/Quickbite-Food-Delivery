<?php
declare(strict_types=1);

// Model: a customer's saved delivery addresses (SRS FR-07, BR-15).
// Every query includes customer_user_id = ?, so a customer only sees and changes
// their own addresses. Orders keep their own copy of the address (address_snapshot),
// so editing or deleting one here never changes an old order.
final class Address
{
    private const SELECT_ADDRESS =
        'SELECT a.address_id, a.zone_id, z.zone_name, z.is_active AS zone_is_active, a.label,
                a.recipient_name, a.phone, a.address_line, a.notes, a.is_default
         FROM customer_addresses a
         JOIN zones z ON z.zone_id = a.zone_id';

    // The customer's addresses, default first.
    public static function listForCustomer(int $customerId): array
    {
        $statement = Database::connection()->prepare(
            self::SELECT_ADDRESS . ' WHERE a.customer_user_id = ? ORDER BY a.is_default DESC, a.address_id ASC'
        );
        $statement->execute([$customerId]);

        return array_map([self::class, 'castTypes'], $statement->fetchAll());
    }

    // One address of this customer, or 404 (also when it belongs to someone else).
    public static function findForCustomer(int $addressId, int $customerId): array
    {
        $statement = Database::connection()->prepare(
            self::SELECT_ADDRESS . ' WHERE a.address_id = ? AND a.customer_user_id = ?'
        );
        $statement->execute([$addressId, $customerId]);
        $address = $statement->fetch();

        if ($address === false) {
            throw new HttpError(404, 'Address not found.');
        }

        return self::castTypes($address);
    }

    // Saves a new address and returns its ID. The first one becomes the default.
    public static function create(int $customerId, array $input): int
    {
        $data = self::validate($input);

        return self::inTransaction($customerId, static function (PDO $db) use ($customerId, $data): int {
            $statement = $db->prepare('SELECT COUNT(*) FROM customer_addresses WHERE customer_user_id = ?');
            $statement->execute([$customerId]);
            $isFirst = (int) $statement->fetchColumn() === 0;

            $statement = $db->prepare(
                'INSERT INTO customer_addresses
                    (customer_user_id, zone_id, label, recipient_name, phone, address_line, notes)
                 VALUES (?, ?, ?, ?, ?, ?, ?)'
            );
            $statement->execute([
                $customerId, $data['zone_id'], $data['label'], $data['recipient_name'],
                $data['phone'], $data['address_line'], $data['notes'],
            ]);
            $addressId = (int) $db->lastInsertId();

            if ($isFirst || $data['is_default']) {
                self::makeDefault($db, $addressId, $customerId);
            }

            return $addressId;
        });
    }

    // Changes an address. is_default = true also makes it the default; false leaves
    // the default as it is, so a customer with addresses always has one.
    public static function update(int $addressId, int $customerId, array $input): void
    {
        self::findForCustomer($addressId, $customerId);
        $data = self::validate($input);

        self::inTransaction($customerId, static function (PDO $db) use ($addressId, $customerId, $data): void {
            // Check again now that the customer is locked: it may have just been deleted.
            self::findForCustomer($addressId, $customerId);

            $statement = $db->prepare(
                'UPDATE customer_addresses
                 SET zone_id = ?, label = ?, recipient_name = ?, phone = ?, address_line = ?, notes = ?
                 WHERE address_id = ? AND customer_user_id = ?'
            );
            $statement->execute([
                $data['zone_id'], $data['label'], $data['recipient_name'], $data['phone'],
                $data['address_line'], $data['notes'], $addressId, $customerId,
            ]);

            if ($data['is_default']) {
                self::makeDefault($db, $addressId, $customerId);
            }
        });
    }

    // Deletes an address. If it was the default, the oldest one left becomes the default.
    public static function delete(int $addressId, int $customerId): void
    {
        self::inTransaction($customerId, static function (PDO $db) use ($addressId, $customerId): void {
            $address = self::findForCustomer($addressId, $customerId);

            $statement = $db->prepare('DELETE FROM customer_addresses WHERE address_id = ? AND customer_user_id = ?');
            $statement->execute([$addressId, $customerId]);

            if ($address['is_default']) {
                $statement = $db->prepare(
                    'UPDATE customer_addresses SET is_default = TRUE
                     WHERE customer_user_id = ? ORDER BY address_id ASC LIMIT 1'
                );
                $statement->execute([$customerId]);
            }
        });
    }

    // One statement sets the chosen address to TRUE and all the customer's others to FALSE.
    private static function makeDefault(PDO $db, int $addressId, int $customerId): void
    {
        $statement = $db->prepare('UPDATE customer_addresses SET is_default = (address_id = ?) WHERE customer_user_id = ?');
        $statement->execute([$addressId, $customerId]);
    }

    // Runs $work in a transaction. Locking the customer's row first makes two requests
    // from the same customer wait for each other, so there is never more than one default.
    private static function inTransaction(int $customerId, callable $work): mixed
    {
        $db = Database::connection();
        $db->beginTransaction();

        try {
            $db->prepare('SELECT user_id FROM users WHERE user_id = ? FOR UPDATE')->execute([$customerId]);
            $result = $work($db);
            $db->commit();
            return $result;
        } catch (Throwable $exception) {
            $db->rollBack();
            throw $exception;
        }
    }

    // Checks the form and returns clean values, or stops with 422 and the field errors.
    private static function validate(array $input): array
    {
        $errors = [];

        $data = [
            'label' => self::text($input, 'label', 'Address label', 50, true, $errors),
            'address_line' => self::text($input, 'address_line', 'Full address', 255, true, $errors),
            'recipient_name' => self::text($input, 'recipient_name', 'Receiver name', 100, false, $errors),
            'phone' => self::text($input, 'phone', 'Receiver phone', 20, false, $errors),
            'notes' => self::text($input, 'notes', 'Delivery note', 255, false, $errors),
            'is_default' => ($input['is_default'] ?? false) === true,
        ];

        // Same rule as registration.
        if ($data['phone'] !== null && preg_match('/^01[0-9]{9}$/D', $data['phone']) !== 1) {
            $errors['phone'] = 'Enter an 11-digit number starting with 01.';
        }

        $zoneId = filter_var($input['zone_id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
        if ($zoneId === false) {
            $errors['zone_id'] = 'Choose a delivery zone.';
        } elseif (!self::isActiveZone($zoneId)) {
            $errors['zone_id'] = 'We do not deliver to this zone. Choose another one.';
        }
        $data['zone_id'] = $zoneId;

        if ($errors !== []) {
            throw new HttpError(422, 'Please check the highlighted fields.', $errors);
        }

        return $data;
    }

    // A trimmed text field, or null if it is empty. Adds to $errors if it is not allowed.
    private static function text(array $input, string $name, string $title, int $max, bool $required, array &$errors): ?string
    {
        $value = $input[$name] ?? '';

        if (!is_string($value)) {
            $errors[$name] = "{$title} must be text.";
            return null;
        }

        $value = trim($value);

        if ($value === '') {
            if ($required) {
                $errors[$name] = "{$title} is required.";
            }
            return null;
        }

        if (mb_strlen($value) > $max) {
            $errors[$name] = "{$title} must be {$max} characters or fewer.";
        }

        return $value;
    }

    private static function isActiveZone(int $zoneId): bool
    {
        $statement = Database::connection()->prepare('SELECT 1 FROM zones WHERE zone_id = ? AND is_active = TRUE');
        $statement->execute([$zoneId]);

        return $statement->fetchColumn() !== false;
    }

    private static function castTypes(array $address): array
    {
        $address['address_id'] = (int) $address['address_id'];
        $address['zone_id'] = (int) $address['zone_id'];
        $address['zone_is_active'] = (bool) $address['zone_is_active'];
        $address['is_default'] = (bool) $address['is_default'];

        return $address;
    }

    private function __construct() {}
}
