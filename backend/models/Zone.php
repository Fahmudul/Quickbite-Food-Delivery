<?php
declare(strict_types=1);

// Model: the supported delivery zones (SRS FR-05, BR-03).
// A zone is switched off (is_active = FALSE), never deleted, because saved addresses
// and restaurant coverage still refer to it.
final class Zone
{
    private const NAME_MIN = 2;
    private const NAME_MAX = 40;

    // Every zone, for the Administrator.
    public static function all(): array
    {
        $statement = Database::connection()->query(
            'SELECT zone_id, zone_name, is_active, created_at FROM zones ORDER BY zone_name'
        );

        return array_map([self::class, 'castTypes'], $statement->fetchAll());
    }

    // Only the zones that can be chosen now, for visitors and every other role.
    public static function active(): array
    {
        $statement = Database::connection()->query(
            'SELECT zone_id, zone_name, is_active, created_at FROM zones WHERE is_active = TRUE ORDER BY zone_name'
        );

        return array_map([self::class, 'castTypes'], $statement->fetchAll());
    }

    // One zone, or 404.
    public static function find(int $zoneId): array
    {
        $statement = Database::connection()->prepare(
            'SELECT zone_id, zone_name, is_active, created_at FROM zones WHERE zone_id = ?'
        );
        $statement->execute([$zoneId]);
        $zone = $statement->fetch();

        if ($zone === false) {
            throw new HttpError(404, 'Delivery zone not found.');
        }

        return self::castTypes($zone);
    }

    // Saves a new zone and returns its ID. A new zone starts Active.
    public static function create(array $input): int
    {
        $name = self::validateName($input['zone_name'] ?? '');

        self::save('INSERT INTO zones (zone_name) VALUES (?)', [$name]);

        return (int) Database::connection()->lastInsertId();
    }

    // Changes only what was sent: the name, the Active/Inactive switch, or both.
    // So renaming a zone can never switch it back on by accident.
    public static function update(int $zoneId, array $input): void
    {
        $zone = self::find($zoneId);

        $hasName = array_key_exists('zone_name', $input);
        $hasActive = array_key_exists('is_active', $input);

        if (!$hasName && !$hasActive) {
            throw new HttpError(422, 'Nothing to change. Send a zone name or a status.');
        }

        if ($hasActive && !is_bool($input['is_active'])) {
            throw new HttpError(422, 'Please check the form.', ['is_active' => 'Status must be true or false.']);
        }

        if ($hasName) {
            $name = self::validateName($input['zone_name']);
            if ($name !== $zone['zone_name']) {
                self::save('UPDATE zones SET zone_name = ? WHERE zone_id = ?', [$name, $zoneId]);
            }
        }

        if ($hasActive) {
            $statement = Database::connection()->prepare('UPDATE zones SET is_active = ? WHERE zone_id = ?');
            $statement->execute([(int) $input['is_active'], $zoneId]);
        }
    }

    // Runs an INSERT or UPDATE that sets zone_name. The UNIQUE key on zone_name refuses
    // a second zone with the same name, also when two requests arrive at the same moment.
    private static function save(string $sql, array $values): void
    {
        try {
            Database::connection()->prepare($sql)->execute($values);
        } catch (PDOException $exception) {
            // 23000 = a database rule was broken, here the UNIQUE zone_name.
            if ($exception->getCode() === '23000') {
                $message = 'This delivery zone already exists.';
                throw new HttpError(409, $message, ['zone_name' => $message]);
            }
            throw $exception;
        }
    }

    // Returns the clean name, or stops with 422. Same rules as the page.
    private static function validateName(mixed $value): string
    {
        // Remove spaces at both ends, and turn repeated spaces into one.
        $name = is_string($value) ? trim((string) preg_replace('/\s+/', ' ', $value)) : '';
        $error = '';

        if ($name === '') {
            $error = 'Please enter a zone name.';
        } elseif (preg_match("/^[A-Za-z0-9][A-Za-z0-9 '-]*$/D", $name) !== 1) {
            $error = 'Use letters, numbers, spaces, hyphens or apostrophes only.';
        } elseif (strlen($name) < self::NAME_MIN) {
            $error = 'Zone name must contain at least ' . self::NAME_MIN . ' characters.';
        } elseif (strlen($name) > self::NAME_MAX) {
            $error = 'Zone name cannot be longer than ' . self::NAME_MAX . ' characters.';
        }

        if ($error !== '') {
            throw new HttpError(422, 'Please check the zone name.', ['zone_name' => $error]);
        }

        return $name;
    }

    private static function castTypes(array $zone): array
    {
        $zone['zone_id'] = (int) $zone['zone_id'];
        $zone['is_active'] = (bool) $zone['is_active'];

        return $zone;
    }

    private function __construct() {}
}
