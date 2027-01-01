<?php
declare(strict_types=1);

require_once __DIR__ . '/../models/Health.php';

// Controller: reads the request, asks the model, sends JSON. No SQL.
class HealthController
{
    private Health $model;

    public function __construct()
    {
        $this->model = new Health();
    }

    public function show(): void
    {
        $status = $this->model->check();

        JsonResponse::send([
            'success' => true,
            'message' => 'QuickBite API is running',
            'database' => $status['database'],
            'environment' => $status['environment'],
        ]);
    }
}
