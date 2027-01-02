<?php
declare(strict_types=1);

require_once __DIR__ . '/../models/AuditSchedule.php';

// Controller: reads the request, asks the AuditSchedule model, sends JSON. No SQL.
// Every method is for the Auditor role only.
class AuditScheduleController
{
    // GET /api/audits               list, filters: ?status=Scheduled&restaurant_id=2
    // GET /api/audits?id=5          one audit
    public function index(): void
    {
        $user = Auth::requireRole('Auditor');

        if (isset($_GET['id'])) {
            $audit = AuditSchedule::findForAuditor(Request::queryInt('id'), $user['user_id']);
            JsonResponse::send(['success' => true, 'data' => $audit]);
            return;
        }

        $status = $_GET['status'] ?? '';
        if ($status === '') {
            $status = null;
        } elseif (!in_array($status, AuditSchedule::STATUSES, true)) {
            throw new HttpError(400, 'Unknown audit status.');
        }

        $restaurantId = ($_GET['restaurant_id'] ?? '') === '' ? null : Request::queryInt('restaurant_id');

        JsonResponse::send([
            'success' => true,
            'data' => AuditSchedule::listForAuditor($user['user_id'], $status, $restaurantId),
        ]);
    }

    // POST /api/audits   {title, audit_type, restaurant_id, scheduled_at, notes}
    public function store(): void
    {
        $user = Auth::requireRole('Auditor');

        $auditId = AuditSchedule::create($user['user_id'], Request::json());

        JsonResponse::send([
            'success' => true,
            'data' => AuditSchedule::findForAuditor($auditId, $user['user_id']),
        ], 201);
    }

    // PUT /api/audits?id=5   same fields as creating
    public function update(): void
    {
        $user = Auth::requireRole('Auditor');
        $auditId = Request::queryInt('id');

        AuditSchedule::update($auditId, $user['user_id'], Request::json());

        JsonResponse::send([
            'success' => true,
            'data' => AuditSchedule::findForAuditor($auditId, $user['user_id']),
        ]);
    }

    // DELETE /api/audits?id=5
    public function destroy(): void
    {
        $user = Auth::requireRole('Auditor');

        AuditSchedule::delete(Request::queryInt('id'), $user['user_id']);

        JsonResponse::send(['success' => true, 'data' => null]);
    }

    // POST /api/audits/complete?id=5   {audit_result, remarks}
    public function complete(): void
    {
        $user = Auth::requireRole('Auditor');
        $auditId = Request::queryInt('id');

        AuditSchedule::complete($auditId, $user['user_id'], Request::json());

        JsonResponse::send([
            'success' => true,
            'data' => AuditSchedule::findForAuditor($auditId, $user['user_id']),
        ]);
    }

    // POST /api/audits/cancel?id=5   {cancellation_reason}
    public function cancel(): void
    {
        $user = Auth::requireRole('Auditor');
        $auditId = Request::queryInt('id');

        AuditSchedule::cancel($auditId, $user['user_id'], Request::json());

        JsonResponse::send([
            'success' => true,
            'data' => AuditSchedule::findForAuditor($auditId, $user['user_id']),
        ]);
    }

    // GET /api/audits/restaurants   approved restaurants with last result and next audit
    public function restaurants(): void
    {
        $user = Auth::requireRole('Auditor');

        JsonResponse::send(['success' => true, 'data' => AuditSchedule::approvedRestaurants($user['user_id'])]);
    }

    // GET /api/audits/history?restaurant_id=2   one restaurant's audits (read-only)
    public function history(): void
    {
        $user = Auth::requireRole('Auditor');

        JsonResponse::send([
            'success' => true,
            'data' => AuditSchedule::historyForRestaurant(Request::queryInt('restaurant_id'), $user['user_id']),
        ]);
    }
}
