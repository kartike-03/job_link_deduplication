
const { randomUUID } = require("crypto");
const { pool } = require("../database/db");
const { validateUrl, normalizeUrl } = require("../utils/urlUtils");

const MAX_URLS_PER_BATCH = 50;

function validationError(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}

async function processSubmission({ urls, category, coordinatorId }) {
  if (!Array.isArray(urls)) {
    throw validationError("URLs must be provided as an array.");
  }

  const cleanedUrls = urls
    .filter((url) => typeof url === "string")
    .map((url) => url.trim())
    .filter(Boolean);

  if (cleanedUrls.length === 0) {
    throw validationError("Please provide at least one job URL.");
  }

  if (cleanedUrls.length > MAX_URLS_PER_BATCH) {
    throw validationError("Maximum 50 URLs are allowed per submission.");
  }

  if (typeof category !== "string" || !category.trim()) {
    throw validationError("Job category is required.");
  }

  const client = await pool.connect();

  const submissionId = randomUUID();
  const now = new Date().toISOString();
  const cleanCategory = category.trim();

  let newJobs = 0;
  let duplicateLinks = 0;
  let invalidLinks = 0;

  const results = [];

  try {
    await client.query("BEGIN");

    // Create the submission batch
    await client.query(
      `INSERT INTO submissions
        (id, coordinator_id, category, total_links,
         new_jobs, duplicate_links, invalid_links, created_at)
       VALUES ($1, $2, $3, $4, 0, 0, 0, $5)`,
      [
        submissionId,
        coordinatorId || "local-user",
        cleanCategory,
        cleanedUrls.length,
        now,
      ]
    );

    for (const originalUrl of cleanedUrls) {
      const itemId = randomUUID();

      // Invalid URL: preserve the attempt and create a review record
      if (!validateUrl(originalUrl)) {
        invalidLinks++;

        await client.query(
          `INSERT INTO submission_items
            (id, submission_id, original_url, normalized_url,
             status, job_id, created_at)
           VALUES ($1, $2, $3, NULL, 'invalid', NULL, $4)`,
          [itemId, submissionId, originalUrl, now]
        );

        await client.query(
          `INSERT INTO review_records
            (id, submission_item_id, status, note, updated_at)
           VALUES ($1, $2, 'pending_review', NULL, NULL)`,
          [randomUUID(), itemId]
        );

        results.push({
          id: itemId,
          submissionId,
          originalUrl,
          normalizedUrl: null,
          status: "invalid",
          jobId: null,
          createdAt: now,
        });

        continue;
      }

      const normalizedUrl = normalizeUrl(originalUrl);

      // The unique constraint makes this safe against concurrent submissions.
      // If the URL already exists, PostgreSQL returns no inserted row.
      const insertJob = await client.query(
        `INSERT INTO jobs
          (id, original_url, normalized_url, category, status, created_at)
         VALUES ($1, $2, $3, $4, 'pending', $5)
         ON CONFLICT (normalized_url) DO NOTHING
         RETURNING id`,
        [
          randomUUID(),
          originalUrl,
          normalizedUrl,
          cleanCategory,
          now,
        ]
      );

      let jobId;
      let status;

      if (insertJob.rowCount === 1) {
        jobId = insertJob.rows[0].id;
        status = "new";
        newJobs++;
      } else {
        // Existing job: retain its original URL and category.
        const existingJob = await client.query(
          `SELECT id FROM jobs WHERE normalized_url = $1`,
          [normalizedUrl]
        );

        if (existingJob.rowCount !== 1) {
          throw new Error(
            "Unable to retrieve the existing job after duplicate detection."
          );
        }

        jobId = existingJob.rows[0].id;
        status = "duplicate";
        duplicateLinks++;
      }

      // Preserve every submission, including duplicates.
      await client.query(
        `INSERT INTO submission_items
          (id, submission_id, original_url, normalized_url,
           status, job_id, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          itemId,
          submissionId,
          originalUrl,
          normalizedUrl,
          status,
          jobId,
          now,
        ]
      );

      results.push({
        id: itemId,
        submissionId,
        originalUrl,
        normalizedUrl,
        status,
        jobId,
        createdAt: now,
      });
    }

    // Update batch totals
    await client.query(
      `UPDATE submissions
       SET new_jobs = $1,
           duplicate_links = $2,
           invalid_links = $3
       WHERE id = $4`,
      [newJobs, duplicateLinks, invalidLinks, submissionId]
    );

    await client.query("COMMIT");

    return {
      submissionId,
      summary: {
        totalReceived: cleanedUrls.length,
        newJobs,
        duplicateLinks,
        invalidLinks,
      },
      results,
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

async function getSubmissions() {
  const result = await pool.query(
    `SELECT
       id,
       coordinator_id AS "coordinatorId",
       category,
       total_links AS "totalLinks",
       new_jobs AS "newJobs",
       duplicate_links AS "duplicateLinks",
       invalid_links AS "invalidLinks",
       created_at AS "createdAt"
     FROM submissions
     ORDER BY created_at DESC`
  );

  return result.rows;
}

async function getSubmissionDetails(submissionId) {
  const submissionResult = await pool.query(
    `SELECT
       id,
       coordinator_id AS "coordinatorId",
       category,
       total_links AS "totalLinks",
       new_jobs AS "newJobs",
       duplicate_links AS "duplicateLinks",
       invalid_links AS "invalidLinks",
       created_at AS "createdAt"
     FROM submissions
     WHERE id = $1`,
    [submissionId]
  );

  if (submissionResult.rowCount === 0) {
    return null;
  }

  const itemsResult = await pool.query(
    `SELECT
       id,
       submission_id AS "submissionId",
       original_url AS "originalUrl",
       normalized_url AS "normalizedUrl",
       status,
       job_id AS "jobId",
       created_at AS "createdAt"
     FROM submission_items
     WHERE submission_id = $1
     ORDER BY created_at ASC`,
    [submissionId]
  );

  return {
    ...submissionResult.rows[0],
    items: itemsResult.rows,
  };
}

module.exports = {
  processSubmission,
  getSubmissions,
  getSubmissionDetails,
};
