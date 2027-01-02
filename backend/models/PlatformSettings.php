<?php
declare(strict_types=1);

// Model: settings for the whole platform (SRS FR-10). The table always has one row.
// Every order keeps its own copy of the fee (orders.delivery_fee), so changing the
// fee here affects new checkouts only.
final class PlatformSettings
{
    private const SETTING_ID = 1;
    private const MAX_FEE = 10000;

    // ['fixed_delivery_fee' => '60.00', 'updated_at' => '2027-01-02 19:31:04']
    // The fee stays text, exactly as MySQL stores it, so no decimals are lost.
    // Checkout must use this value, never a fee sent by the browser.
    public static function get(): array
    {
        $statement = Database::connection()->prepare(
            'SELECT fixed_delivery_fee, updated_at FROM platform_settings WHERE setting_id = ?'
        );
        $statement->execute([self::SETTING_ID]);
        $settings = $statement->fetch();

        if ($settings === false) {
            throw new RuntimeException('platform_settings has no row. Import database/seeds.sql.');
        }

        return $settings;
    }

    // Saves the new fee and which Administrator changed it.
    public static function updateDeliveryFee(int $adminId, array $input): void
    {
        $fee = self::validateFee($input['fixed_delivery_fee'] ?? '');

        $statement = Database::connection()->prepare(
            'UPDATE platform_settings SET fixed_delivery_fee = ?, updated_by_admin_id = ? WHERE setting_id = ?'
        );
        $statement->execute([$fee, $adminId, self::SETTING_ID]);
    }

    // Returns the clean fee, or stops with 422. Same rules as the page.
    private static function validateFee(mixed $value): string
    {
        // JSON may hold the fee as text ("60.50") or as a number (60.5).
        $fee = is_string($value) || is_int($value) || is_float($value) ? trim((string) $value) : '';
        $error = '';

        if ($fee === '') {
            $error = 'Please enter the delivery fee.';
        } elseif (preg_match('/^[0-9]+(\.[0-9]{1,2})?$/D', $fee) !== 1) {
            // This also refuses negative amounts, because "-" is not a digit.
            $error = 'Enter a valid amount with up to 2 decimal places.';
        } elseif ((float) $fee > self::MAX_FEE) {
            $error = 'The delivery fee cannot exceed ৳10,000.';
        }

        if ($error !== '') {
            throw new HttpError(422, 'Please check the delivery fee.', ['fixed_delivery_fee' => $error]);
        }

        return $fee;
    }

    private function __construct() {}
}
