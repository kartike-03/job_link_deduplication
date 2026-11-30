
const { pool } = require("../database/db");

// Retrieve all unique jobs with their original submission information
async function getJobs() {
  const result = await pool.query(`
    SELECT
      j.id,
      j.original_url AS "originalUrl",
      j.normalized_url AS "normalizedUrl",
      j.category,
      j.status,
      j.created_at AS "createdAt",
      COALESCE(first_submission.coordinator_id, 'Unknown') AS "coordinatorId",
      COUNT(DISTINCT si.submission_id)::INTEGER AS "totalSubmissions",
      COALESCE(MAX(si.created_at), j.created_at) AS "lastSubmittedAt"
    FROM jobs j
    LEFT JOIN submission_items si
      ON si.job_id = j.id
    LEFT JOIN LATERAL (
      SELECT s.coordinator_id
      FROM submission_items first_item
      JOIN submissions s
        ON s.id = first_item.submission_id
      WHERE first_item.job_id = j.id
      ORDER BY first_item.created_at ASC, first_item.id ASC
      LIMIT 1
    ) first_submission ON TRUE
    GROUP BY
      j.id,
      j.original_url,
      j.normalized_url,
      j.category,
      j.status,
      j.created_at,
      first_submission.coordinator_id
    ORDER BY j.created_at DESC
  `);

  return result.rows;
}

// Retrieve one job with its complete submission history
async function getJobDetails(jobId) {
  const jobResult = await pool.query(
    `SELECT
       id,
       original_url AS "originalUrl",
       normalized_url AS "normalizedUrl",
       category,
       status,
       created_at AS "createdAt"
     FROM jobs
     WHERE id = $1`,
    [jobId]
  );

  if (jobResult.rowCount === 0) {
    return null;
  }

  const historyResult = await pool.query(
    `SELECT
       si.submission_id AS "submissionId",
       COALESCE(s.coordinator_id, 'Unknown') AS "coordinatorId",
       COALESCE(s.category, 'Unknown') AS "category",
       si.original_url AS "originalUrl",
       si.normalized_url AS "normalizedUrl",
       si.status AS "submissionStatus",
       si.created_at AS "submittedAt"
     FROM submission_items si
     LEFT JOIN submissions s
       ON s.id = si.submission_id
     WHERE si.job_id = $1
     ORDER BY si.created_at ASC, si.id ASC`,
    [jobId]
  );

  const history = historyResult.rows;
  const uniqueSubmissionIds = new Set(
    history.map((item) => item.submissionId)
  );

  return {
    ...jobResult.rows[0],
    coordinatorId: history[0]?.coordinatorId || "Unknown",
    totalSubmissions: uniqueSubmissionIds.size,
    submissionHistory: history,
  };
}

// Retrieve all duplicate URL submissions
async function getDuplicateJobs() {
  const result = await pool.query(`
    SELECT
      si.id,
      j.id AS "jobId",

      -- Original unique job information
      j.original_url AS "originalJobUrl",
      j.normalized_url AS "normalizedUrl",
      j.category AS "originalCategory",

      -- Duplicate submission information
      si.original_url AS "duplicateUrl",
      COALESCE(s.category, 'Unknown') AS "submittedCategory",
      COALESCE(s.coordinator_id, 'Unknown') AS "coordinatorId",
      si.submission_id AS "submissionId",
      si.created_at AS "submittedAt"

    FROM submission_items si
    JOIN jobs j
      ON j.id = si.job_id
    LEFT JOIN submissions s
      ON s.id = si.submission_id
    WHERE si.status = 'duplicate'
    ORDER BY si.created_at DESC
  `);

  return result.rows;
}

module.exports = {
  getJobs,
  getJobDetails,
  getDuplicateJobs,
};
