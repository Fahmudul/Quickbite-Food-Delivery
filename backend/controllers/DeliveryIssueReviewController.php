<?php
declare(strict_types=1);

require_once __DIR__ . '/../models/DeliveryIssueReview.php';

// Controller: reads the request, asks the DeliveryIssueReview model, sends JSON. No SQL.
// Every method is for the Administrator only.
class DeliveryIssueReviewController
{
    // GET /api/admin/delivery-issues         every report
    // GET /api/admin/delivery-issues?id=3    one report
    public function index(): void
    {
        Auth::requireRole('Administrator');

        $data = isset($_GET['id'])
            ? DeliveryIssueReview::find(Request::queryInt('id'))
            : DeliveryIssueReview::all();

        JsonResponse::send(['success' => true, 'data' => $data]);
    }

    // POST /api/admin/delivery-issues/close?id=3   {resolution_notes}
    public function close(): void
    {
        $user = Auth::requireRole('Administrator');
        $issueId = Request::queryInt('id');

        DeliveryIssueReview::close($issueId, $user['user_id'], Request::json());

        JsonResponse::send(['success' => true, 'data' => DeliveryIssueReview::find($issueId)]);
    }

    // POST /api/admin/delivery-issues/fail?id=3   {resolution_notes}   the reason is required
    public function fail(): void
    {
        $user = Auth::requireRole('Administrator');
        $issueId = Request::queryInt('id');

        DeliveryIssueReview::fail($issueId, $user['user_id'], Request::json());

        JsonResponse::send(['success' => true, 'data' => DeliveryIssueReview::find($issueId)]);
    }
}
