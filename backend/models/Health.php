<?php
declare(strict_types=1);

// Model: talks to the database. No JSON, no HTML.
class Health
{
    public function check(): array
    {
        Database::connection()->query('SELECT 1');

        return [
            'database' => 'connected',
            'environment' => 'local',
        ];
    }
}
