
const express = require("express");

const {
  getJobs,
  getJobDetails,
  getDuplicateJobs,
} = require("../services/jobService");

const router = express.Router();

// Get all unique jobs
router.get("/", async (req, res) => {
  try {
    const jobs = await getJobs();

    res.json({
      success: true,
      total: jobs.length,
      data: jobs,
    });
  } catch (error) {
    console.error("Get jobs error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve jobs.",
    });
  }
});

// Keep this route before /:id
router.get("/duplicates", async (req, res) => {
  try {
    const duplicates = await getDuplicateJobs();

    res.json({
      success: true,
      total: duplicates.length,
      data: duplicates,
    });
  } catch (error) {
    console.error("Get duplicate jobs error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve duplicate jobs.",
    });
  }
});

// Get individual job details
router.get("/:id", async (req, res) => {
  try {
    const job = await getJobDetails(req.params.id);

    if (!job) {
      return res.status(404).json({
        success: false,
        message: "Job not found.",
      });
    }

    res.json({
      success: true,
      data: job,
    });
  } catch (error) {
    console.error("Get job details error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve job details.",
    });
  }
});

module.exports = router;
