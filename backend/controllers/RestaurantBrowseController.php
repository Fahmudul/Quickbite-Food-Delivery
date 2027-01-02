<?php
declare(strict_types=1);

require_once __DIR__ . '/../models/RestaurantBrowse.php';

// Controller: reads the request, asks the RestaurantBrowse model, sends JSON. No SQL.
// Every method is for the Customer role only.
class RestaurantBrowseController
{
    // GET /api/restaurants?zone_id=1
    public function index(): void
    {
        Auth::requireRole('Customer');

        JsonResponse::send(['success' => true, 'data' => RestaurantBrowse::listByZone(Request::queryInt('zone_id'))]);
    }

    // GET /api/restaurants/menu?id=2   {restaurant, zones, menu_items}
    public function menu(): void
    {
        Auth::requireRole('Customer');

        JsonResponse::send(['success' => true, 'data' => RestaurantBrowse::menu(Request::queryInt('id'))]);
    }
}
