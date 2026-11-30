
const { pool } = require("../database/db");

// Retrieve invalid URL submissions for administrator review
async function getIncompleteRecords() {
  const result = await pool.query(`
    SELECT
      si.id,
      si.submission_id AS "submissionId",
      si.original_url AS "originalUrl",
      si.normalized_url AS "normalizedUrl",
      si.status AS "submissionStatus",
      rr.status AS "reviewStatus",
      COALESCE(rr.note, '') AS "reviewNote",
      COALESCE(s.coordinator_id, 'Unknown') AS "coordinatorId",
      COALESCE(s.category, 'Unknown') AS "category",
      si.created_at AS "submittedAt"
    FROM submission_items si
    JOIN review_records rr
      ON rr.submission_item_id = si.id
    LEFT JOIN submissions s
      ON s.id = si.submission_id
    WHERE si.status = 'invalid'
    ORDER BY si.created_at DESC
  `);

  return result.rows;
}

// Update review status for an incomplete record
async function updateReviewStatus(
  recordId,
  { reviewStatus, reviewNote }
) {
  const allowedStatuses = [
    "pending_review",
    "reviewed",
    "resolved",
  ];

  if (!allowedStatuses.includes(reviewStatus)) {
    const error = new Error("Invalid review status.");
    error.statusCode = 400;
    throw error;
  }

  const note =
    typeof reviewNote === "string"
      ? reviewNote.trim()
      : "";

  const result = await pool.query(
    `UPDATE review_records rr
     SET
       status = $1,
       note = $2,
       updated_at = NOW()
     FROM submission_items si
     WHERE rr.submission_item_id = si.id
       AND si.id = $3
       AND si.status = 'invalid'
     RETURNING
       si.id,
       si.status AS "submissionStatus",
       rr.status AS "reviewStatus",
       COALESCE(rr.note, '') AS "reviewNote",
       rr.updated_at AS "reviewUpdatedAt"`,
    [reviewStatus, note, recordId]
  );

  if (result.rowCount === 0) {
    return null;
  }

  return result.rows[0];
}

module.exports = {
  getIncompleteRecords,
  updateReviewStatus,
};
