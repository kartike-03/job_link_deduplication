
const express = require("express");

const {
  getIncompleteRecords,
  updateReviewStatus,
} = require("../services/reviewService");

const router = express.Router();

// Get incomplete records
router.get("/", async (req, res) => {
  try {
    const records = await getIncompleteRecords();

    res.json({
      success: true,
      total: records.length,
      data: records,
    });
  } catch (error) {
    console.error("Get incomplete records error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve incomplete records.",
    });
  }
});

// Update review status
router.patch("/:id", async (req, res) => {
  try {
    const result = await updateReviewStatus(
      req.params.id,
      req.body
    );

    if (!result) {
      return res.status(404).json({
        success: false,
        message: "Incomplete record not found.",
      });
    }

    res.json({
      success: true,
      message: "Review status updated successfully.",
      data: result,
    });
  } catch (error) {
    console.error("Update review status error:", error);

    res.status(error.statusCode || 500).json({
      success: false,
      message:
        error.statusCode === 400
          ? error.message
          : "Unable to update review status.",
    });
  }
});

module.exports = router;
