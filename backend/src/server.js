
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const submissionRoutes = require("./routes/submissionRoutes");
const jobRoutes = require("./routes/jobRoutes");
const reviewRoutes = require("./routes/reviewRoutes");

const app = express();

app.use(cors());
app.use(express.json({ limit: "100kb" }));

// API home
app.get("/", (req, res) => {
  res.json({
    message: "Job Link Deduplicator API is running",
    status: "success",
  });
});

// Health check
app.get("/api/health", (req, res) => {
  res.json({
    status: "healthy",
    service: "backend",
  });
});

// Submission APIs
app.use("/api/submissions", submissionRoutes);

// Processed Jobs APIs
app.use("/api/jobs", jobRoutes);

// Incomplete Records / Review APIs
app.use("/api/review", reviewRoutes);

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
