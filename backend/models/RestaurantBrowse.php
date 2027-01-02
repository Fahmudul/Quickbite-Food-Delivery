<?php
declare(strict_types=1);

// Model: what customers see when they browse (SRS FR-08, FR-12, BR-02, BR-03). Read-only.
// Only Approved restaurants that serve an active zone are ever returned. Closed ones
// are returned too, with their status, so the page can show that they take no orders.
final class RestaurantBrowse
{
    // Restaurants serving one active zone: open ones first, then by name.
    public static function listByZone(int $zoneId): array
    {
        $db = Database::connection();

        $statement = $db->prepare('SELECT 1 FROM zones WHERE zone_id = ? AND is_active = TRUE');
        $statement->execute([$zoneId]);

        if ($statement->fetchColumn() === false) {
            throw new HttpError(404, 'We do not deliver to this zone.');
        }

        $statement = $db->prepare(
            "SELECT r.restaurant_id, r.name, r.cuisine, r.order_acceptance_status
             FROM restaurants r
             JOIN restaurant_zones rz ON rz.restaurant_id = r.restaurant_id
             WHERE rz.zone_id = ? AND r.approval_status = 'Approved'
             ORDER BY r.order_acceptance_status = 'Accepting Orders' DESC, r.name ASC, r.restaurant_id ASC"
        );
        $statement->execute([$zoneId]);
        $restaurants = $statement->fetchAll();

        foreach ($restaurants as &$restaurant) {
            $restaurant['restaurant_id'] = (int) $restaurant['restaurant_id'];
        }

        return $restaurants;
    }

    // One restaurant, the active zones it serves, and its menu.
    // 404 if it is missing, not Approved, or serves no active zone.
    public static function menu(int $restaurantId): array
    {
        $db = Database::connection();

        $statement = $db->prepare(
            "SELECT restaurant_id, name, cuisine, description, order_acceptance_status
             FROM restaurants
             WHERE restaurant_id = ? AND approval_status = 'Approved'"
        );
        $statement->execute([$restaurantId]);
        $restaurant = $statement->fetch();

        $statement = $db->prepare(
            'SELECT z.zone_id, z.zone_name
             FROM restaurant_zones rz
             JOIN zones z ON z.zone_id = rz.zone_id
             WHERE rz.restaurant_id = ? AND z.is_active = TRUE
             ORDER BY z.zone_name ASC'
        );
        $statement->execute([$restaurantId]);
        $zones = $statement->fetchAll();

        if ($restaurant === false || $zones === []) {
            throw new HttpError(404, 'Restaurant not found.');
        }

        $restaurant['restaurant_id'] = (int) $restaurant['restaurant_id'];
        foreach ($zones as &$zone) {
            $zone['zone_id'] = (int) $zone['zone_id'];
        }
        unset($zone);

        return ['restaurant' => $restaurant, 'zones' => $zones, 'menu_items' => self::menuItems($restaurantId)];
    }

    // Hidden items are left out. The stock number is turned into is_available here,
    // so it never leaves the server (FR-12).
    private static function menuItems(int $restaurantId): array
    {
        $statement = Database::connection()->prepare(
            "SELECT menu_item_id, category, name, description, price, image_url,
                    (manual_availability = 'Available' AND stock_quantity > 0) AS is_available
             FROM menu_items
             WHERE restaurant_id = ? AND is_enabled = TRUE
             ORDER BY category ASC, name ASC, menu_item_id ASC"
        );
        $statement->execute([$restaurantId]);
        $items = $statement->fetchAll();

        foreach ($items as &$item) {
            $item['menu_item_id'] = (int) $item['menu_item_id'];
            $item['is_available'] = (bool) $item['is_available'];
        }

        return $items;
    }

    private function __construct() {}
}
