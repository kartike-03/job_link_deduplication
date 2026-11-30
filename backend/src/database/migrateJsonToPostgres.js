
require("dotenv").config();

const fs = require("fs");
const path = require("path");
const { randomUUID } = require("crypto");
const { pool } = require("./db");

const backupPath = path.join(
  __dirname,
  "../../data/store.backup.json"
);

async function migrate() {
  const client = await pool.connect();

  try {
    // Read the verified backup
    if (!fs.existsSync(backupPath)) {
      throw new Error("store.backup.json was not found.");
    }

    const data = JSON.parse(
      fs.readFileSync(backupPath, "utf8")
    );

    const { jobs, submissions, submissionItems } = data;

    if (
      !Array.isArray(jobs) ||
      !Array.isArray(submissions) ||
      !Array.isArray(submissionItems)
    ) {
      throw new Error("Invalid JSON backup structure.");
    }

    // Verify relationships before importing
    const submissionIds = new Set(submissions.map(x => x.id));
    const jobIds = new Set(jobs.map(x => x.id));

    for (const item of submissionItems) {
      if (!submissionIds.has(item.submissionId)) {
        throw new Error(
          `Missing submission for item ${item.id}`
        );
      }

      if (item.jobId && !jobIds.has(item.jobId)) {
        throw new Error(
          `Missing job for item ${item.id}`
        );
      }
    }

    console.log("Backup loaded successfully.");
    console.log("Jobs:", jobs.length);
    console.log("Submissions:", submissions.length);
    console.log("Submission items:", submissionItems.length);

    await client.query("BEGIN");

    // Refuse to import into non-empty destination tables
    const existing = await client.query(`
      SELECT
        (SELECT COUNT(*) FROM jobs) AS jobs,
        (SELECT COUNT(*) FROM submissions) AS submissions,
        (SELECT COUNT(*) FROM submission_items) AS items,
        (SELECT COUNT(*) FROM review_records) AS reviews
    `);

    const counts = existing.rows[0];

    if (Object.values(counts).some(value => Number(value) !== 0)) {
      throw new Error(
        "Migration stopped: destination tables are not empty. " +
        "No existing records were changed."
      );
    }

    // 1. Migrate jobs
    for (const job of jobs) {
      await client.query(
        `INSERT INTO jobs
          (id, original_url, normalized_url, category, status, created_at)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          job.id,
          job.originalUrl,
          job.normalizedUrl,
          job.category,
          job.status,
          job.createdAt
        ]
      );
    }

    // 2. Migrate submission batches
    for (const submission of submissions) {
      await client.query(
        `INSERT INTO submissions
          (id, coordinator_id, category, total_links,
           new_jobs, duplicate_links, invalid_links, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          submission.id,
          submission.coordinatorId,
          submission.category,
          submission.totalLinks,
          submission.newJobs,
          submission.duplicateLinks,
          submission.invalidLinks,
          submission.createdAt
        ]
      );
    }

    // 3. Migrate every submitted URL
    for (const item of submissionItems) {
      await client.query(
        `INSERT INTO submission_items
          (id, submission_id, original_url, normalized_url,
           status, job_id, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          item.id,
          item.submissionId,
          item.originalUrl,
          item.normalizedUrl,
          item.status,
          item.jobId,
          item.createdAt
        ]
      );
    }

    // 4. Create separate review records for invalid URLs
    const invalidItems = submissionItems.filter(
      item => item.status === "invalid"
    );

    for (const item of invalidItems) {
      await client.query(
        `INSERT INTO review_records
          (id, submission_item_id, status, note, updated_at)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          randomUUID(),
          item.id,
          item.reviewStatus || "pending_review",
          item.reviewNote || null,
          item.reviewUpdatedAt || null
        ]
      );
    }

    // Verify imported counts before committing
    const verification = await client.query(`
      SELECT
        (SELECT COUNT(*) FROM jobs) AS jobs,
        (SELECT COUNT(*) FROM submissions) AS submissions,
        (SELECT COUNT(*) FROM submission_items) AS items,
        (SELECT COUNT(*) FROM review_records) AS reviews
    `);

    const actual = verification.rows[0];

    const expected = {
      jobs: jobs.length,
      submissions: submissions.length,
      items: submissionItems.length,
      reviews: invalidItems.length
    };

    for (const key of Object.keys(expected)) {
      if (Number(actual[key]) !== expected[key]) {
        throw new Error(
          `Verification failed for ${key}: ` +
          `expected ${expected[key]}, got ${actual[key]}`
        );
      }
    }

    await client.query("COMMIT");

    console.log("\nMIGRATION SUCCESSFUL!");
    console.log("Jobs:", actual.jobs);
    console.log("Submissions:", actual.submissions);
    console.log("Submission items:", actual.items);
    console.log("Review records:", actual.reviews);

  } catch (error) {
    await client.query("ROLLBACK");

    console.error("\nMIGRATION FAILED.");
    console.error("Transaction rolled back.");
    console.error(error.message);

    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

migrate();
