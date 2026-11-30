
const express = require("express");

const {
  processSubmission,
  getSubmissions,
  getSubmissionDetails,
} = require("../services/submissionService");

const router = express.Router();

// Create a new submission
router.post("/", async (req, res) => {
  try {
    const result = await processSubmission(req.body);

    res.status(201).json({
      success: true,
      message: "Job links processed successfully.",
      data: result,
    });
  } catch (error) {
    console.error("Process submission error:", error);

    res.status(error.statusCode || 500).json({
      success: false,
      message:
        error.statusCode === 400
          ? error.message
          : "Unable to process job links. Please try again.",
    });
  }
});

// Get all submissions
router.get("/", async (req, res) => {
  try {
    const submissions = await getSubmissions();

    res.json({
      success: true,
      data: submissions,
    });
  } catch (error) {
    console.error("Get submissions error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve submissions.",
    });
  }
});

// Get individual submission details
router.get("/:id", async (req, res) => {
  try {
    const submission = await getSubmissionDetails(req.params.id);

    if (!submission) {
      return res.status(404).json({
        success: false,
        message: "Submission not found.",
      });
    }

    res.json({
      success: true,
      data: submission,
    });
  } catch (error) {
    console.error("Get submission details error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve submission details.",
    });
  }
});

module.exports = router;
