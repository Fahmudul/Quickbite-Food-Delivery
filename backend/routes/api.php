<?php
declare(strict_types=1);

// 'METHOD /api/path' => [Controller class, method name]
//
// Each person adds lines ONLY inside their own section, in both parts of this file
// (the require_once list and the routes list). Keeping to your own section means
// two branches never change the same lines, so merging does not conflict.

// ---------- Controllers: shared ----------
require_once __DIR__ . '/../controllers/HealthController.php';

// ---------- Controllers: Yusha ----------
require_once __DIR__ . '/../controllers/SessionController.php';
require_once __DIR__ . '/../controllers/AuditScheduleController.php';
// ---------- end Yusha ----------

// ---------- Controllers: Raiyan ----------
require_once __DIR__ . '/../controllers/AuthController.php';
// ---------- end Raiyan ----------

// ---------- Controllers: Ehatesam ----------
// ---------- end Ehatesam ----------

// ---------- Controllers: Hamza ----------
require_once __DIR__ . '/../controllers/ZoneController.php';
require_once __DIR__ . '/../controllers/PlatformSettingsController.php';
require_once __DIR__ . '/../controllers/RiderAssignmentController.php';
require_once __DIR__ . '/../controllers/DeliveryIssueReviewController.php';
require_once __DIR__ . '/../controllers/OrderCancellationController.php';
// ---------- end Hamza ----------

// ---------- Controllers: Fahmudul ----------
require_once __DIR__ . '/../controllers/AddressController.php';
// ---------- end Fahmudul ----------

return [
    // ---------- Routes: shared ----------
    'GET /api/health' => [HealthController::class, 'show'],

    // ---------- Routes: Yusha (shared helpers, Auditor) ----------
    'GET /api/session' => [SessionController::class, 'show'],
    'GET /api/audits' => [AuditScheduleController::class, 'index'],
    'POST /api/audits' => [AuditScheduleController::class, 'store'],
    'PUT /api/audits' => [AuditScheduleController::class, 'update'],
    'DELETE /api/audits' => [AuditScheduleController::class, 'destroy'],
    'GET /api/audits/restaurants' => [AuditScheduleController::class, 'restaurants'],
    'GET /api/audits/history' => [AuditScheduleController::class, 'history'],
    'POST /api/audits/complete' => [AuditScheduleController::class, 'complete'],
    'POST /api/audits/cancel' => [AuditScheduleController::class, 'cancel'],
    // ---------- end Yusha ----------

    // ---------- Routes: Raiyan (Restaurant Manager, login) ----------
    'POST /api/auth/register' => [AuthController::class, 'register'],
    'POST /api/auth/login' => [AuthController::class, 'login'],
    'POST /api/auth/logout' => [AuthController::class, 'logout'],
    // ---------- end Raiyan ----------

    // ---------- Routes: Ehatesam (Delivery Rider, account, password reset) ----------
    // ---------- end Ehatesam ----------

    // ---------- Routes: Hamza (Administrator) ----------
    'GET /api/zones' => [ZoneController::class, 'index'],
    'POST /api/zones' => [ZoneController::class, 'store'],
    'PUT /api/zones' => [ZoneController::class, 'update'],
    'GET /api/settings/delivery-fee' => [PlatformSettingsController::class, 'show'],
    'PUT /api/settings/delivery-fee' => [PlatformSettingsController::class, 'update'],
    'GET /api/admin/orders' => [RiderAssignmentController::class, 'orders'],
    'GET /api/admin/available-riders' => [RiderAssignmentController::class, 'availableRiders'],
    'POST /api/assignments' => [RiderAssignmentController::class, 'store'],
    'DELETE /api/assignments' => [RiderAssignmentController::class, 'destroy'],
    'POST /api/orders/cancel' => [OrderCancellationController::class, 'cancel'],
    'GET /api/admin/delivery-issues' => [DeliveryIssueReviewController::class, 'index'],
    'POST /api/admin/delivery-issues/close' => [DeliveryIssueReviewController::class, 'close'],
    'POST /api/admin/delivery-issues/fail' => [DeliveryIssueReviewController::class, 'fail'],
    // ---------- end Hamza ----------

    // ---------- Routes: Fahmudul (Customer) ----------
    'GET /api/addresses' => [AddressController::class, 'index'],
    'POST /api/addresses' => [AddressController::class, 'store'],
    'PUT /api/addresses' => [AddressController::class, 'update'],
    'DELETE /api/addresses' => [AddressController::class, 'destroy'],
    // ---------- end Fahmudul ----------
];
