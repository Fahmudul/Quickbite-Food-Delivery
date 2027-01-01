<?php
declare(strict_types=1);

require_once __DIR__ . '/../controllers/HealthController.php';

// 'METHOD /api/path' => [Controller class, method name]
return [
    'GET /api/health' => [HealthController::class, 'show'],
];
