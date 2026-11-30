
import { useEffect, useState } from "react";
import "./App.css";

const API_URL = "http://localhost:5000";

// ==========================================
// COMMON HELPERS
// ==========================================

function formatDate(date) {
  return date ? new Date(date).toLocaleString() : "—";
}

async function copyText(value) {
  try {
    await navigator.clipboard.writeText(value);
    alert("Copied to clipboard!");
  } catch {
    alert("Unable to copy. Please copy manually.");
  }
}

// ==========================================
// JOB SUBMISSIONS COMPONENT
// ==========================================

function SubmissionManagement({ submissions }) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [selected, setSelected] = useState(null);
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const categories = [
    "All",
    ...new Set(submissions.map((s) => s.category)),
  ];

  const filtered = submissions.filter((s) => {
    const term = search.toLowerCase();

    return (
      ((s.id || "").toLowerCase().includes(term) ||
        (s.coordinatorId || "").toLowerCase().includes(term)) &&
      (category === "All" || s.category === category)
    );
  });

  async function viewDetails(submission) {
    setSelected(submission);
    setDetails(null);
    setError("");
    setLoading(true);

    try {
      const response = await fetch(
        `${API_URL}/api/submissions/${submission.id}`
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to load submission.");
      }

      setDetails(result.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="main">
      <header className="page-header">
        <div>
          <h1>Job Submissions</h1>
          <p>Manage and review all coordinator submissions.</p>
        </div>

        <div className="total-count">
          {submissions.length} Submissions
        </div>
      </header>

      {selected ? (
        <section className="submission-card">
          <button
            className="back-button"
            onClick={() => {
              setSelected(null);
              setDetails(null);
              setError("");
            }}
          >
            ← Back to Submissions
          </button>

          <h2>Submission Details</h2>

          {loading && <p>Loading submission details...</p>}
          {error && <div className="message error">{error}</div>}

          {details && (
            <>
              <div className="detail-info">
                <p><strong>Submission ID:</strong> {details.id}</p>
                <p><strong>Coordinator:</strong> {details.coordinatorId}</p>
                <p><strong>Category:</strong> {details.category}</p>
                <p><strong>Date:</strong> {formatDate(details.createdAt)}</p>
              </div>

              <div className="result-grid">
                <div>
                  <strong>{details.totalLinks}</strong>
                  <span>Total URLs</span>
                </div>
                <div>
                  <strong>{details.newJobs}</strong>
                  <span>New Jobs</span>
                </div>
                <div>
                  <strong>{details.duplicateLinks}</strong>
                  <span>Duplicates</span>
                </div>
                <div>
                  <strong>{details.invalidLinks}</strong>
                  <span>Invalid</span>
                </div>
              </div>

              <h3>Submitted URLs</h3>

              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Original URL</th>
                      <th>Normalized URL</th>
                      <th>Status</th>
                      <th>Job ID</th>
                    </tr>
                  </thead>

                  <tbody>
                    {(details.items || []).map((item) => (
                      <tr key={item.id}>
                        <td className="url-cell">{item.originalUrl}</td>
                        <td className="url-cell">{item.normalizedUrl || "—"}</td>
                        <td>
                          <span className={`status-tag ${item.status}`}>
                            {item.status}
                          </span>
                        </td>
                        <td>{item.jobId || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      ) : (
        <section className="submission-card">
          <div className="filter-row">
            <input
              placeholder="Search coordinator or submission ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {categories.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </div>

          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Submission ID</th>
                  <th>Coordinator</th>
                  <th>Category</th>
                  <th>Date</th>
                  <th>Total URLs</th>
                  <th>New</th>
                  <th>Duplicates</th>
                  <th>Invalid</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {filtered.map((item) => (
                  <tr key={item.id}>
                    <td>{item.id.slice(0, 8)}...</td>
                    <td>{item.coordinatorId}</td>
                    <td>{item.category}</td>
                    <td>{new Date(item.createdAt).toLocaleDateString()}</td>
                    <td>{item.totalLinks}</td>
                    <td>{item.newJobs}</td>
                    <td>{item.duplicateLinks}</td>
                    <td>{item.invalidLinks}</td>
                    <td>
                      <button
                        className="view-button"
                        onClick={() => viewDetails(item)}
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}

                {filtered.length === 0 && (
                  <tr>
                    <td colSpan="9">No submissions found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </main>
  );
}

// ==========================================
// PROCESSED JOBS COMPONENT
// ==========================================

function ProcessedJobs({ refreshKey }) {
  const [jobs, setJobs] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [status, setStatus] = useState("All");
  const [selected, setSelected] = useState(null);
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [error, setError] = useState("");

  async function loadJobs() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/api/jobs`);
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to retrieve jobs.");
      }

      setJobs(result.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadJobs();
  }, [refreshKey]);

  const categories = [
    "All",
    ...new Set(jobs.map((job) => job.category).filter(Boolean)),
  ];

  const statuses = [
    "All",
    ...new Set(jobs.map((job) => job.status).filter(Boolean)),
  ];

  const filteredJobs = jobs.filter((job) => {
    const term = search.toLowerCase();

    const matchesSearch = [
      job.id,
      job.originalUrl,
      job.normalizedUrl,
      job.coordinatorId,
    ].some((value) => (value || "").toLowerCase().includes(term));

    const matchesCategory =
      category === "All" || job.category === category;

    const matchesStatus =
      status === "All" || job.status === status;

    return matchesSearch && matchesCategory && matchesStatus;
  });

  async function viewJob(job) {
    setSelected(job);
    setDetails(null);
    setError("");
    setDetailsLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/jobs/${job.id}`);
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to load job details.");
      }

      setDetails(result.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setDetailsLoading(false);
    }
  }

  return (
    <main className="main">
      <header className="page-header">
        <div>
          <h1>Processed Jobs</h1>
          <p>View and manage all unique jobs collected from coordinators.</p>
        </div>

        <div className="total-count">
          {jobs.length} Unique Jobs
        </div>
      </header>

      {selected ? (
        <section className="submission-card">
          <button
            className="back-button"
            onClick={() => {
              setSelected(null);
              setDetails(null);
              setError("");
            }}
          >
            ← Back to Processed Jobs
          </button>

          <h2>Job Details</h2>

          {detailsLoading && <p>Loading job details...</p>}
          {error && <div className="message error">{error}</div>}

          {details && (
            <>
              <div className="detail-info">
                <p><strong>Job ID:</strong> {details.id}</p>

                <p>
                  <strong>Original URL:</strong>
                  <a href={details.originalUrl} target="_blank" rel="noreferrer">
                    {details.originalUrl}
                  </a>
                  <button
                    className="view-button"
                    onClick={() => copyText(details.originalUrl)}
                  >
                    Copy
                  </button>
                </p>

                <p>
                  <strong>Normalized URL:</strong>
                  {details.normalizedUrl}
                  <button
                    className="view-button"
                    onClick={() => copyText(details.normalizedUrl)}
                  >
                    Copy
                  </button>
                </p>

                <p><strong>Category:</strong> {details.category}</p>
                <p><strong>First Coordinator:</strong> {details.coordinatorId}</p>
                <p><strong>Status:</strong> {details.status}</p>
                <p><strong>First Submitted:</strong> {formatDate(details.createdAt)}</p>
                <p><strong>Total Submissions:</strong> {details.totalSubmissions}</p>
              </div>

              <h3>Submission History</h3>

              <p>Every original submission associated with this unique job.</p>

              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Coordinator</th>
                      <th>Category Submitted</th>
                      <th>Original URL</th>
                      <th>Submission Result</th>
                      <th>Date</th>
                    </tr>
                  </thead>

                  <tbody>
                    {(details.submissionHistory || []).map((item, index) => (
                      <tr key={`${item.submissionId}-${index}`}>
                        <td>{item.coordinatorId}</td>
                        <td>{item.category}</td>
                        <td className="url-cell">{item.originalUrl}</td>
                        <td>
                          <span className={`status-tag ${item.submissionStatus}`}>
                            {item.submissionStatus}
                          </span>
                        </td>
                        <td>{formatDate(item.submittedAt)}</td>
                      </tr>
                    ))}

                    {(details.submissionHistory || []).length === 0 && (
                      <tr>
                        <td colSpan="5">No submission history found.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      ) : (
        <section className="submission-card">
          <div className="filter-row">
            <input
              placeholder="Search job ID, URL or coordinator..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {categories.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>

            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              {statuses.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>

            <button className="view-button" onClick={loadJobs}>
              Refresh
            </button>
          </div>

          {error && <div className="message error">{error}</div>}

          {loading ? (
            <p>Loading processed jobs...</p>
          ) : (
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Job ID</th>
                    <th>Original URL</th>
                    <th>Category</th>
                    <th>Coordinator</th>
                    <th>First Submitted</th>
                    <th>Submissions</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredJobs.map((job) => (
                    <tr key={job.id}>
                      <td>{job.id.slice(0, 8)}...</td>

                      <td className="url-cell">
                        {job.originalUrl}
                      </td>

                      <td>{job.category}</td>
                      <td>{job.coordinatorId}</td>
                      <td>{new Date(job.createdAt).toLocaleDateString()}</td>
                      <td>{job.totalSubmissions}</td>

                      <td>
                        <span className={`status-tag ${job.status}`}>
                          {job.status}
                        </span>
                      </td>

                      <td>
                        <button
                          className="view-button"
                          onClick={() => viewJob(job)}
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  ))}

                  {filteredJobs.length === 0 && (
                    <tr>
                      <td colSpan="8">No jobs found.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </main>
  );
}

// ==========================================
// DUPLICATE JOBS COMPONENT
// ==========================================

function DuplicateJobs() {
  const [duplicates, setDuplicates] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedJob, setSelectedJob] = useState(null);
  const [jobDetails, setJobDetails] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  async function loadDuplicates() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/api/jobs/duplicates`);
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to load duplicates.");
      }

      setDuplicates(result.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDuplicates();
  }, []);

  const categories = [
    "All",
    ...new Set(
      duplicates.map((item) => item.submittedCategory).filter(Boolean)
    ),
  ];

  const filteredDuplicates = duplicates.filter((item) => {
    const term = search.toLowerCase();

    const matchesSearch = [
      item.duplicateUrl,
      item.originalJobUrl,
      item.coordinatorId,
      item.jobId,
    ].some((value) => (value || "").toLowerCase().includes(term));

    const matchesCategory =
      category === "All" || item.submittedCategory === category;

    return matchesSearch && matchesCategory;
  });

  async function viewOriginalJob(item) {
    setSelectedJob(item);
    setJobDetails(null);
    setError("");
    setDetailsLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/jobs/${item.jobId}`);
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to load original job.");
      }

      setJobDetails(result.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setDetailsLoading(false);
    }
  }

  return (
    <main className="main">
      <header className="page-header">
        <div>
          <h1>Duplicate Jobs</h1>
          <p>
            Review repeated job links submitted by coordinators.
          </p>
        </div>

        <div className="total-count">
          {duplicates.length} Duplicate URLs
        </div>
      </header>

      {selectedJob ? (
        <section className="submission-card">
          <button
            className="back-button"
            onClick={() => {
              setSelectedJob(null);
              setJobDetails(null);
              setError("");
            }}
          >
            ← Back to Duplicate Jobs
          </button>

          <h2>Original Job Details</h2>

          {detailsLoading && <p>Loading original job...</p>}
          {error && <div className="message error">{error}</div>}

          {jobDetails && (
            <>
              <div className="detail-info">
                <p><strong>Job ID:</strong> {jobDetails.id}</p>
                <p>
                  <strong>Original URL:</strong>{" "}
                  <a
                    href={jobDetails.originalUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {jobDetails.originalUrl}
                  </a>
                </p>
                <p><strong>Normalized URL:</strong> {jobDetails.normalizedUrl}</p>
                <p><strong>Original Category:</strong> {jobDetails.category}</p>
                <p><strong>Status:</strong> {jobDetails.status}</p>
                <p><strong>Total Submission Batches:</strong> {jobDetails.totalSubmissions}</p>
              </div>

              <h3>Complete Submission History</h3>

              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Coordinator</th>
                      <th>Submitted Category</th>
                      <th>Submitted URL</th>
                      <th>Result</th>
                      <th>Date</th>
                    </tr>
                  </thead>

                  <tbody>
                    {(jobDetails.submissionHistory || []).map((entry, index) => (
                      <tr key={`${entry.submissionId}-${index}`}>
                        <td>{entry.coordinatorId}</td>
                        <td>{entry.category}</td>
                        <td className="url-cell">{entry.originalUrl}</td>
                        <td>
                          <span className={`status-tag ${entry.submissionStatus}`}>
                            {entry.submissionStatus}
                          </span>
                        </td>
                        <td>{formatDate(entry.submittedAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      ) : (
        <section className="submission-card">
          <div className="filter-row">
            <input
              placeholder="Search duplicate URL, job ID or coordinator..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {categories.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>

            <button className="view-button" onClick={loadDuplicates}>
              Refresh
            </button>
          </div>

          {error && <div className="message error">{error}</div>}

          {loading ? (
            <p>Loading duplicate jobs...</p>
          ) : (
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Duplicate URL</th>
                    <th>Original Job URL</th>
                    <th>Original Category</th>
                    <th>Submitted Category</th>
                    <th>Coordinator</th>
                    <th>Submitted At</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredDuplicates.map((item) => (
                    <tr key={item.id}>
                      <td className="url-cell">{item.duplicateUrl}</td>
                      <td className="url-cell">{item.originalJobUrl}</td>
                      <td>{item.originalCategory}</td>
                      <td>{item.submittedCategory}</td>
                      <td>{item.coordinatorId}</td>
                      <td>{formatDate(item.submittedAt)}</td>
                      <td>
                        <button
                          className="view-button"
                          onClick={() => viewOriginalJob(item)}
                        >
                          View Original
                        </button>
                      </td>
                    </tr>
                  ))}

                  {filteredDuplicates.length === 0 && (
                    <tr>
                      <td colSpan="7">No duplicate submissions found.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </main>
  );
}

// ==========================================
// INCOMPLETE RECORDS COMPONENT
// ==========================================

function IncompleteRecords() {
  const [records, setRecords] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [drafts, setDrafts] = useState({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadRecords() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/api/review`);
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to load incomplete records.");
      }

      setRecords(result.data || []);

      const initialDrafts = {};
      (result.data || []).forEach((record) => {
        initialDrafts[record.id] = {
          reviewStatus: record.reviewStatus || "pending_review",
          reviewNote: record.reviewNote || "",
        };
      });

      setDrafts(initialDrafts);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadRecords();
  }, []);

  function updateDraft(recordId, field, value) {
    setDrafts((previous) => ({
      ...previous,
      [recordId]: {
        ...previous[recordId],
        [field]: value,
      },
    }));
  }

  async function saveReview(recordId) {
    const draft = drafts[recordId];

    if (!draft) return;

    setSavingId(recordId);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(`${API_URL}/api/review/${recordId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(draft),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to update review.");
      }

      setRecords((previous) =>
        previous.map((record) =>
          record.id === recordId
            ? {
                ...record,
                reviewStatus: result.data.reviewStatus,
                reviewNote: result.data.reviewNote,
                reviewUpdatedAt: result.data.reviewUpdatedAt,
              }
            : record
        )
      );

      setSuccess("Review updated successfully.");
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingId(null);
    }
  }

  const pendingCount = records.filter(
    (record) => record.reviewStatus === "pending_review"
  ).length;

  const reviewedCount = records.filter(
    (record) => record.reviewStatus === "reviewed"
  ).length;

  const resolvedCount = records.filter(
    (record) => record.reviewStatus === "resolved"
  ).length;

  const filteredRecords = records.filter((record) => {
    const term = search.toLowerCase();

    const matchesSearch = [
      record.originalUrl,
      record.category,
      record.coordinatorId,
      record.submissionId,
    ].some((value) => (value || "").toLowerCase().includes(term));

    const matchesStatus =
      statusFilter === "All" || record.reviewStatus === statusFilter;

    return matchesSearch && matchesStatus;
  });

  return (
    <main className="main">
      <header className="page-header">
        <div>
          <h1>Incomplete Records</h1>
          <p>Review invalid and incomplete job link submissions.</p>
        </div>

        <div className="total-count">
          {records.length} Records
        </div>
      </header>

      <section className="stats">
        <div className="stat-card">
          <span>Total Records</span>
          <h2>{records.length}</h2>
        </div>

        <div className="stat-card">
          <span>Pending Review</span>
          <h2>{pendingCount}</h2>
        </div>

        <div className="stat-card">
          <span>Reviewed</span>
          <h2>{reviewedCount}</h2>
        </div>

        <div className="stat-card">
          <span>Resolved</span>
          <h2>{resolvedCount}</h2>
        </div>
      </section>

      <section className="submission-card">
        <div className="filter-row">
          <input
            placeholder="Search URL, category or coordinator..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All Review Statuses</option>
            <option value="pending_review">Pending Review</option>
            <option value="reviewed">Reviewed</option>
            <option value="resolved">Resolved</option>
          </select>

          <button className="view-button" onClick={loadRecords}>
            Refresh
          </button>
        </div>

        {error && <div className="message error">{error}</div>}
        {success && <div className="message success">{success}</div>}

        {loading ? (
          <p>Loading incomplete records...</p>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Submitted URL</th>
                  <th>Category</th>
                  <th>Coordinator</th>
                  <th>Submitted At</th>
                  <th>Review Status</th>
                  <th>Review Note</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredRecords.map((record) => {
                  const draft = drafts[record.id] || {
                    reviewStatus: record.reviewStatus,
                    reviewNote: record.reviewNote || "",
                  };

                  return (
                    <tr key={record.id}>
                      <td className="url-cell">
                        {record.originalUrl}
                      </td>

                      <td>{record.category}</td>
                      <td>{record.coordinatorId}</td>
                      <td>{formatDate(record.submittedAt)}</td>

                      <td>
                        <select
                          value={draft.reviewStatus}
                          onChange={(e) =>
                            updateDraft(
                              record.id,
                              "reviewStatus",
                              e.target.value
                            )
                          }
                        >
                          <option value="pending_review">
                            Pending Review
                          </option>
                          <option value="reviewed">Reviewed</option>
                          <option value="resolved">Resolved</option>
                        </select>
                      </td>

                      <td>
                        <textarea
                          rows={2}
                          placeholder="Add review note..."
                          value={draft.reviewNote}
                          onChange={(e) =>
                            updateDraft(
                              record.id,
                              "reviewNote",
                              e.target.value
                            )
                          }
                        />
                      </td>

                      <td>
                        <button
                          className="view-button"
                          onClick={() => saveReview(record.id)}
                          disabled={savingId === record.id}
                        >
                          {savingId === record.id ? "Saving..." : "Save"}
                        </button>
                      </td>
                    </tr>
                  );
                })}

                {filteredRecords.length === 0 && (
                  <tr>
                    <td colSpan="7">
                      No incomplete records found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}

// ==========================================
// MAIN APPLICATION
// ==========================================

function App() {
  const [apiStatus, setApiStatus] = useState("Checking...");
  const [jobLinks, setJobLinks] = useState("");
  const [category, setCategory] = useState("General");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [summary, setSummary] = useState(null);

  const [submissions, setSubmissions] = useState([]);
  const [activePage, setActivePage] = useState("Dashboard");
  const [jobsRefreshKey, setJobsRefreshKey] = useState(0);

  const [stats, setStats] = useState({
    submissions: 0,
    links: 0,
    unique: 0,
    duplicates: 0,
  });

  // Load dashboard information

  async function loadDashboard() {
    try {
      const [healthResponse, submissionResponse] = await Promise.all([
        fetch(`${API_URL}/api/health`),
        fetch(`${API_URL}/api/submissions`),
      ]);

      if (!healthResponse.ok || !submissionResponse.ok) {
        throw new Error("Backend unavailable");
      }

      const health = await healthResponse.json();
      const submissionData = await submissionResponse.json();

      setApiStatus(health.status);

      const submissionList = submissionData.data || [];
      setSubmissions(submissionList);

      setStats({
        submissions: submissionList.length,
        links: submissionList.reduce(
          (sum, item) => sum + (item.totalLinks || 0), 0
        ),
        unique: submissionList.reduce(
          (sum, item) => sum + (item.newJobs || 0), 0
        ),
        duplicates: submissionList.reduce(
          (sum, item) => sum + (item.duplicateLinks || 0), 0
        ),
      });
    } catch (err) {
      console.error("Dashboard loading error:", err);
      setApiStatus("Disconnected");
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  // Submit job links

  async function handleSubmit(e) {
    e.preventDefault();

    setError("");
    setSuccess("");
    setSummary(null);

    const urls = jobLinks
      .split(/\r?\n/)
      .map((url) => url.trim())
      .filter(Boolean);

    if (urls.length === 0) {
      setError("Please enter at least one URL.");
      return;
    }

    if (urls.length > 50) {
      setError("Maximum 50 URLs are allowed per batch.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/submissions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          category,
          coordinatorId: "local-user",
          urls,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Submission failed.");
      }

      setSummary(result.data.summary);
      setSuccess("Job links submitted and processed successfully!");
      setJobLinks("");

      await loadDashboard();
      setJobsRefreshKey((key) => key + 1);
    } catch (err) {
      setError(err.message || "Unable to connect to backend.");
    } finally {
      setLoading(false);
    }
  }

  const navigation = [
  "Dashboard",
  "Job Submissions",
  "Processed Jobs",
  "Duplicate Jobs",
  "Incomplete Records",
  "Settings",
    ];

  return (
    <div className="app">

      <aside className="sidebar">
        <h2>JobFlow</h2>
        <p className="sidebar-label">WORKSPACE</p>

        {navigation.map((page) => (
          <div
            key={page}
            className={`nav-item ${activePage === page ? "active" : ""}`}
            onClick={() => setActivePage(page)}
          >
            {page}
          </div>
        ))}

        <div className="sidebar-footer">
          Job Link Deduplicator v1.0
        </div>
      </aside>

      {activePage === "Dashboard" ? (
        <main className="main">
          <header className="topbar">
            <div>
              <h1>Dashboard</h1>
              <p>Manage and process job links from multiple sources.</p>
            </div>

            <div className="status">
              <span className={apiStatus === "healthy" ? "dot online" : "dot"} />
              API: {apiStatus}
            </div>
          </header>

          <section className="stats">
            <div className="stat-card">
              <span>Total Submissions</span>
              <h2>{stats.submissions}</h2>
            </div>

            <div className="stat-card">
              <span>Total Job Links</span>
              <h2>{stats.links}</h2>
            </div>

            <div className="stat-card">
              <span>Unique Jobs</span>
              <h2>{stats.unique}</h2>
            </div>

            <div className="stat-card">
              <span>Duplicates Removed</span>
              <h2>{stats.duplicates}</h2>
            </div>
          </section>

          <section className="submission-card">
            <h2>Submit Job Links</h2>
            <p>Paste multiple job URLs below. Enter one URL per line.</p>

            <form onSubmit={handleSubmit}>
              <label>Job Category</label>

              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option>General</option>
                <option>Software & IT</option>
                <option>Finance</option>
                <option>Marketing</option>
                <option>Human Resources</option>
                <option>Operations</option>
              </select>

              <label>Job URLs (Maximum 50)</label>

              <textarea
                placeholder={"https://www.linkedin.com/jobs/view/123456\nhttps://example.com/careers/job-123"}
                value={jobLinks}
                onChange={(e) => setJobLinks(e.target.value)}
                rows={8}
                required
              />

              <p>
                {jobLinks.split(/\r?\n/).filter((url) => url.trim()).length} / 50 URLs
              </p>

              <button type="submit" disabled={loading}>
                {loading ? "Processing..." : "Submit Job Links"}
              </button>
            </form>

            {error && <div className="message error">{error}</div>}
            {success && <div className="message success">{success}</div>}

            {summary && (
              <div className="results">
                <h3>Submission Results</h3>

                <div className="result-grid">
                  <div>
                    <strong>{summary.totalReceived}</strong>
                    <span>Received</span>
                  </div>
                  <div>
                    <strong>{summary.newJobs}</strong>
                    <span>New Jobs</span>
                  </div>
                  <div>
                    <strong>{summary.duplicateLinks}</strong>
                    <span>Duplicates</span>
                  </div>
                  <div>
                    <strong>{summary.invalidLinks}</strong>
                    <span>Invalid</span>
                  </div>
                </div>
              </div>
            )}
          </section>
        </main>

      ) : activePage === "Job Submissions" ? (
        <SubmissionManagement submissions={submissions} />

      
      ) : activePage === "Processed Jobs" ? (
        <ProcessedJobs refreshKey={jobsRefreshKey} />

      ) : activePage === "Duplicate Jobs" ? (
        <DuplicateJobs />

      ) : activePage === "Incomplete Records" ? (
        <IncompleteRecords />

      ) : (
        <main className="main">
          <header className="topbar">
            <div>
              <h1>{activePage}</h1>
              <p>This section is planned for the next development milestone.</p>
            </div>

            <div className="status">
              <span className="dot online" />
              API: {apiStatus}
            </div>
          </header>

          <section className="submission-card">
            <h2>{activePage}</h2>
            <p>This module will be implemented next.</p>
          </section>
        </main>
      )}
    </div>
  );
}

export default App;
