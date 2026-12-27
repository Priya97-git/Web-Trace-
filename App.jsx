
import { useEffect, useMemo, useState } from "react";
import "./App.css";

const API = "http://127.0.0.1:8000";

const menuItems = [
  { name: "Dashboard", icon: "▦", subtitle: "Overview" },
  { name: "Browser History", icon: "◷", subtitle: "Web activity" },
  { name: "Download Analysis", icon: "⇩", subtitle: "File inspection" },
  { name: "URL Investigation", icon: "⌕", subtitle: "Threat indicators" },
  { name: "Timeline", icon: "⌁", subtitle: "Event sequence" },
  { name: "Evidence Integrity", icon: "⬡", subtitle: "SHA-256 verification" },
];

function StatCard({ icon, label, value, note, accent = "blue" }) {
  return (
    <div className={`stat-card ${accent}`}>
      <div className="stat-top">
        <span className="stat-icon">{icon}</span>
        <span className="stat-indicator">LIVE DATA</span>
      </div>
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
      <div className="stat-note">{note}</div>
    </div>
  );
}

function SectionHeading({ eyebrow, title, description, action }) {
  return (
    <div className="section-heading">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
      {action && <div>{action}</div>}
    </div>
  );
}

function RiskBadge({ risk }) {
  const value = String(risk || "Unknown").toLowerCase();
  let className = "risk-neutral";

  if (value.includes("high")) className = "risk-high";
  else if (value.includes("review") || value.includes("medium")) className = "risk-review";
  else if (value.includes("low")) className = "risk-low";

  return (
    <span className={`risk-badge ${className}`}>
      {risk || "Unknown"}
    </span>
  );
}

function EmptyState({ icon = "⌕", title, message }) {
  return (
    <div className="empty-state">
      <div className="empty-icon">{icon}</div>
      <h3>{title}</h3>
      <p>{message}</p>
    </div>
  );
}

export default function App() {
  const [activePage, setActivePage] = useState("Dashboard");
  const [backendStatus, setBackendStatus] = useState("Checking");

  const [historyData, setHistoryData] = useState([]);
  const [historyFile, setHistoryFile] = useState(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");

  const [urlResults, setUrlResults] = useState([]);
  const [urlLoading, setUrlLoading] = useState(false);
  const [urlError, setUrlError] = useState("");

  const [downloads, setDownloads] = useState([]);
  const [downloadLoading, setDownloadLoading] = useState(false);
  const [downloadError, setDownloadError] = useState("");
  const [downloadSearch, setDownloadSearch] = useState("");

  const [timelineSearch, setTimelineSearch] = useState("");
  const [timelineOrder, setTimelineOrder] = useState("newest");

  const [evidenceFile, setEvidenceFile] = useState(null);
  const [evidenceResult, setEvidenceResult] = useState(null);
  const [evidenceLoading, setEvidenceLoading] = useState(false);
  const [evidenceError, setEvidenceError] = useState("");
  const [copied, setCopied] = useState(false);
  const [hashCount, setHashCount] = useState(0);

  const [notice, setNotice] = useState("");

  useEffect(() => {
    checkBackend();
  }, []);

  useEffect(() => {
    if (activePage === "Download Analysis") {
      loadDownloads();
    }
  }, [activePage]);

  async function checkBackend() {
    try {
      const response = await fetch(`${API}/api/health`);
      if (!response.ok) throw new Error("Backend unavailable");
      setBackendStatus("Connected");
    } catch {
      setBackendStatus("Offline");
    }
  }

  async function uploadHistory() {
    if (!historyFile) {
      setHistoryError("Please select a browser history database first.");
      return;
    }

    setHistoryLoading(true);
    setHistoryError("");
    setNotice("");

    try {
      const formData = new FormData();
      formData.append("file", historyFile);

      const response = await fetch(`${API}/api/browser-history`, {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Could not analyse the database.");
      }

      const records = Array.isArray(data)
        ? data
        : data.results || data.history || data.records || [];

      if (!Array.isArray(records)) {
        throw new Error("Unexpected browser history response format.");
      }

      setHistoryData(records);
      setUrlResults([]);
      setNotice(`${records.length} browser history records loaded successfully.`);
    } catch (error) {
      setHistoryError(error.message || "Unable to analyse this file.");
    } finally {
      setHistoryLoading(false);
    }
  }

  async function investigateUrls() {
    if (!historyData.length) {
      setUrlError("Upload and analyse a browser history database first.");
      return;
    }

    setUrlLoading(true);
    setUrlError("");

    try {
      const uniqueUrls = [
        ...new Set(historyData.map((item) => item.url).filter(Boolean)),
      ];

      const response = await fetch(`${API}/api/url-investigation`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ urls: uniqueUrls }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "URL investigation failed.");
      }

      const results = Array.isArray(data)
        ? data
        : data.results || data.investigations || [];

      if (!Array.isArray(results)) {
        throw new Error("Unexpected URL investigation response format.");
      }

      setUrlResults(results);
    } catch (error) {
      setUrlError(error.message || "Unable to investigate URLs.");
    } finally {
      setUrlLoading(false);
    }
  }

  async function loadDownloads() {
    setDownloadLoading(true);
    setDownloadError("");

    try {
      const response = await fetch(`${API}/api/downloads`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Could not load download records.");
      }

      const records = Array.isArray(data)
        ? data
        : data.results || data.downloads || [];

      if (!Array.isArray(records)) {
        throw new Error("Unexpected download response format.");
      }

      setDownloads(records);
    } catch (error) {
      setDownloadError(error.message || "Unable to load downloads.");
    } finally {
      setDownloadLoading(false);
    }
  }

  async function generateHash() {
    if (!evidenceFile) {
      setEvidenceError("Please choose a file to calculate its hash.");
      return;
    }

    setEvidenceLoading(true);
    setEvidenceError("");
    setEvidenceResult(null);
    setCopied(false);

    try {
      const formData = new FormData();
      formData.append("file", evidenceFile);

      const response = await fetch(`${API}/api/evidence-integrity`, {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Hash generation failed.");
      }

      if (!data.sha256_hash) {
        throw new Error("The API response did not contain a SHA-256 hash.");
      }

      setEvidenceResult(data);
      setHashCount((count) => count + 1);
    } catch (error) {
      setEvidenceError(error.message || "Unable to generate hash.");
    } finally {
      setEvidenceLoading(false);
    }
  }

  async function copyHash() {
    const digest =
      evidenceResult?.sha256_hash ||
      evidenceResult?.sha256 ||
      evidenceResult?.hash ||
      "";

    if (!digest) {
      setEvidenceError("No hash is available to copy.");
      return;
    }

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(digest);
      } else {
        const textArea = document.createElement("textarea");
        textArea.value = digest;
        textArea.style.position = "fixed";
        textArea.style.opacity = "0";
        document.body.appendChild(textArea);
        textArea.select();

        const successful = document.execCommand("copy");
        document.body.removeChild(textArea);

        if (!successful) {
          throw new Error("Copy failed");
        }
      }

      setCopied(true);
      setEvidenceError("");

      setTimeout(() => {
        setCopied(false);
      }, 2500);
    } catch {
      setEvidenceError(
        "Copy failed. Please select and copy the hash manually."
      );
    }
  }

  const filteredDownloads = useMemo(() => {
    const query = downloadSearch.toLowerCase();

    return downloads.filter((item) =>
      [
        item.file_name,
        item.file_type,
        item.file_path,
        item.source_url,
        item.risk,
        item.status,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(query)
    );
  }, [downloads, downloadSearch]);

  const timelineData = useMemo(() => {
    const query = timelineSearch.toLowerCase();

    return [...historyData]
      .filter((item) =>
        [item.title, item.url, item.visit_time, item.last_visit_time]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(query)
      )
      .sort((a, b) => {
        const dateA = new Date(
          a.visit_time || a.last_visit_time || 0
        ).getTime();

        const dateB = new Date(
          b.visit_time || b.last_visit_time || 0
        ).getTime();

        return timelineOrder === "newest"
          ? dateB - dateA
          : dateA - dateB;
      });
  }, [historyData, timelineSearch, timelineOrder]);

  const lowDownloads = downloads.filter((item) =>
    String(item.risk || item.status || "").toLowerCase().includes("low")
  ).length;

  const reviewDownloads = downloads.filter((item) =>
    String(item.risk || item.status || "").toLowerCase().includes("review")
  ).length;

  const highUrls = urlResults.filter((item) =>
    String(item.risk || item.status || "").toLowerCase().includes("high")
  ).length;

  const reviewUrls = urlResults.filter((item) =>
    String(item.risk || item.status || "").toLowerCase().includes("review")
  ).length;

  const lowUrls = urlResults.filter((item) =>
    String(item.risk || item.status || "").toLowerCase().includes("low")
  ).length;

  function renderDashboard() {
    return (
      <>
        <div className="hero-panel">
          <div className="hero-content">
            <div className="hero-tag">
              <span className="pulse-dot" /> DIGITAL FORENSICS PLATFORM
            </div>

            <h1>
              Investigate.<br />
              <span>Discover the Evidence.</span>
            </h1>

            <p>
              A browser activity analysis and digital forensics workspace
              designed to examine artefacts, investigate URLs and verify
              evidence integrity.
            </p>

            <button
              className="primary-button"
              onClick={() => setActivePage("Browser History")}
            >
              Start Investigation <span>↗</span>
            </button>
          </div>

          <div className="hero-visual" aria-hidden="true">
            <div className="radar-ring ring-one" />
            <div className="radar-ring ring-two" />
            <div className="radar-ring ring-three" />
            <div className="radar-center">⌕</div>
            <div className="radar-cross horizontal" />
            <div className="radar-cross vertical" />
            <span className="radar-point point-one" />
            <span className="radar-point point-two" />
            <span className="radar-point point-three" />
            <div className="radar-caption">EVIDENCE SCAN</div>
          </div>

          <div className="hero-footer">
            <span>WEBTRACE / INVESTIGATION ENVIRONMENT</span>
            <span>VERSION 1.3.0</span>
          </div>
        </div>

        <SectionHeading
          eyebrow="INVESTIGATION OVERVIEW"
          title="Command Center"
          description="A snapshot of the current analysis session."
        />

        <div className="stats-grid">
          <StatCard
            icon="◷"
            label="Browser Records"
            value={historyData.length}
            note="Loaded from selected database"
            accent="blue"
          />
          <StatCard
            icon="⇩"
            label="Download Records"
            value={downloads.length}
            note="Available download artefacts"
            accent="purple"
          />
          <StatCard
            icon="⌕"
            label="URLs Investigated"
            value={urlResults.length}
            note="Unique URLs analysed"
            accent="cyan"
          />
          <StatCard
            icon="⬡"
            label="Hashes Generated"
            value={hashCount}
            note="This session only"
            accent="green"
          />
        </div>

        <div className="dashboard-grid">
          <div className="panel">
            <div className="panel-heading">
              <div>
                <div className="eyebrow">ANALYSIS MODULES</div>
                <h3>Investigation Workspace</h3>
              </div>
              <span className="panel-symbol">⌘</span>
            </div>

            <div className="module-list">
              {menuItems.slice(1).map((item, index) => (
                <button
                  className="module-row"
                  key={item.name}
                  onClick={() => setActivePage(item.name)}
                >
                  <span className="module-icon">{item.icon}</span>
                  <span className="module-text">
                    <strong>{item.name}</strong>
                    <small>{item.subtitle}</small>
                  </span>
                  <span className="module-number">0{index + 1}</span>
                  <span className="module-arrow">↗</span>
                </button>
              ))}
            </div>
          </div>

          <div className="panel">
            <div className="panel-heading">
              <div>
                <div className="eyebrow">SYSTEM STATUS</div>
                <h3>Environment Monitor</h3>
              </div>
              <span className="panel-symbol">⌁</span>
            </div>

            <div className="system-status">
              <div className="status-row">
                <span className="status-light" />
                <div>
                  <strong>API Connection</strong>
                  <small>FastAPI backend</small>
                </div>
                <RiskBadge risk={backendStatus} />
              </div>

              <div className="status-row">
                <span className="status-light green" />
                <div>
                  <strong>Frontend Interface</strong>
                  <small>React application</small>
                </div>
                <RiskBadge risk="Active" />
              </div>

              <div className="status-row">
                <span className="status-light blue" />
                <div>
                  <strong>Evidence Processing</strong>
                  <small>SHA-256 capability</small>
                </div>
                <RiskBadge risk="Ready" />
              </div>
            </div>

            <div className="system-note">
              <span>ⓘ</span>
              <p>
                Use authorised copies of browser artefacts. Analysis results
                are indicators for manual review, not proof of malicious
                activity.
              </p>
            </div>
          </div>
        </div>

        <div className="panel quick-panel">
          <div>
            <div className="eyebrow">QUICK ACCESS</div>
            <h3>Ready to examine evidence?</h3>
            <p>Upload a sample browser database to begin your investigation.</p>
          </div>

          <button
            className="secondary-button"
            onClick={() => setActivePage("Browser History")}
          >
            Open Browser Analysis <span>→</span>
          </button>
        </div>
      </>
    );
  }

  function renderHistory() {
    return (
      <>
        <SectionHeading
          eyebrow="ARTEFACT ACQUISITION / 01"
          title="Browser History Analysis"
          description="Import an authorised browser history database and inspect its browsing records."
        />

        <div className="panel upload-panel">
          <div className="upload-icon">◷</div>

          <div className="upload-copy">
            <h3>Import Browser Artefact</h3>
            <p>
              Select a SQLite browser history database (.db, .sqlite or
              .sqlite3).
            </p>
          </div>

          <input
            id="history-upload"
            className="file-input"
            type="file"
            accept=".db,.sqlite,.sqlite3"
            onChange={(event) => {
              setHistoryFile(event.target.files?.[0] || null);
              setHistoryError("");
              setNotice("");
            }}
          />

          <label htmlFor="history-upload" className="file-picker">
            {historyFile ? historyFile.name : "Choose database"}
          </label>

          <button
            className="primary-button"
            onClick={uploadHistory}
            disabled={historyLoading}
          >
            {historyLoading ? "Analysing..." : "Analyse Database"} <span>↗</span>
          </button>

          {historyError && (
            <div className="error-message">{historyError}</div>
          )}

          {notice && <div className="success-message">{notice}</div>}
        </div>

        <div className="stats-grid compact-stats">
          <StatCard
            icon="◷"
            label="Records Loaded"
            value={historyData.length}
            note="Current analysis session"
          />

          <StatCard
            icon="⌕"
            label="Unique URLs"
            value={new Set(
              historyData.map((item) => item.url).filter(Boolean)
            ).size}
            note="Distinct web addresses"
            accent="cyan"
          />
        </div>

        <div className="panel">
          <div className="panel-heading">
            <div>
              <div className="eyebrow">EXTRACTED ARTEFACTS</div>
              <h3>Browser History Records</h3>
            </div>
            <span className="record-count">
              {historyData.length} RECORDS
            </span>
          </div>

          {historyData.length ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Page Title</th>
                    <th>URL</th>
                    <th>Visit Count</th>
                    <th>Visit Time</th>
                  </tr>
                </thead>

                <tbody>
                  {historyData.map((item, index) => (
                    <tr key={`${item.url}-${index}`}>
                      <td className="muted-cell">{index + 1}</td>
                      <td className="title-cell">
                        {item.title || "Untitled page"}
                      </td>
                      <td className="url-cell">{item.url || "—"}</td>
                      <td>{item.visit_count ?? "—"}</td>
                      <td>
                        {item.visit_time || item.last_visit_time || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              icon="◷"
              title="No browser records loaded"
              message="Choose a sample database above and run the analysis to view extracted records here."
            />
          )}
        </div>
      </>
    );
  }

  function renderDownloads() {
    return (
      <>
        <SectionHeading
          eyebrow="ARTEFACT EXAMINATION / 02"
          title="Download Analysis"
          description="Review downloaded file metadata and identify file types that may require further examination."
          action={
            <button className="secondary-button" onClick={loadDownloads}>
              ↻ Refresh
            </button>
          }
        />

        <div className="stats-grid">
          <StatCard
            icon="⇩"
            label="Total Downloads"
            value={downloads.length}
            note="Records returned by API"
          />

          <StatCard
            icon="✓"
            label="Low Risk"
            value={lowDownloads}
            note="No configured extension flag"
            accent="green"
          />

          <StatCard
            icon="⚑"
            label="Needs Review"
            value={reviewDownloads}
            note="File type flagged for review"
            accent="purple"
          />
        </div>

        <div className="panel">
          <div className="panel-heading">
            <div>
              <div className="eyebrow">FILE ARTEFACTS</div>
              <h3>Downloaded Files</h3>
            </div>
            <span className="record-count">
              {filteredDownloads.length} MATCHING
            </span>
          </div>

          <input
            className="search-input"
            placeholder="⌕  Search file name, type or path..."
            value={downloadSearch}
            onChange={(event) => setDownloadSearch(event.target.value)}
          />

          {downloadError && (
            <div className="error-message">{downloadError}</div>
          )}

          {downloadLoading ? (
            <EmptyState
              icon="◌"
              title="Loading download records"
              message="Retrieving file metadata from the backend..."
            />
          ) : filteredDownloads.length ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>File Name</th>
                    <th>Type</th>
                    <th>File Path</th>
                    <th>Assessment</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredDownloads.map((item, index) => (
                    <tr key={item.id || `${item.file_name}-${index}`}>
                      <td className="muted-cell">
                        {item.id || index + 1}
                      </td>
                      <td className="title-cell">
                        {item.file_name || "Unknown file"}
                      </td>
                      <td>
                        <span className="type-chip">
                          {item.file_type || "—"}
                        </span>
                      </td>
                      <td className="url-cell">
                        {item.file_path || "—"}
                      </td>
                      <td>
                        <RiskBadge
                          risk={item.risk || item.status || "Unknown"}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              icon="⇩"
              title="No download records found"
              message="Download records will appear here when returned by the backend."
            />
          )}
        </div>

        <p className="disclaimer">
          Note: A file extension is only a review indicator. It does not
          establish that a file is malicious or safe.
        </p>
      </>
    );
  }

  function renderUrlInvestigation() {
    return (
      <>
        <SectionHeading
          eyebrow="URL EXAMINATION / 03"
          title="URL Investigation"
          description="Apply transparent heuristic checks to URLs extracted from the loaded browser history."
          action={
            <button
              className="primary-button"
              onClick={investigateUrls}
              disabled={urlLoading}
            >
              {urlLoading ? "Investigating..." : "Run Investigation"}{" "}
              <span>↗</span>
            </button>
          }
        />

        <div className="panel info-panel">
          <span className="info-icon">⌕</span>
          <div>
            <strong>Investigation source</strong>
            <p>
              URLs are collected from the browser history records currently
              loaded in this session. Load a database under Browser History
              Analysis first.
            </p>
          </div>
        </div>

        {urlError && <div className="error-message">{urlError}</div>}

        <div className="stats-grid">
          <StatCard
            icon="⚑"
            label="High Indicators"
            value={highUrls}
            note="Requires priority review"
            accent="red"
          />

          <StatCard
            icon="◈"
            label="Review Indicators"
            value={reviewUrls}
            note="Requires manual inspection"
            accent="purple"
          />

          <StatCard
            icon="✓"
            label="Low Indicators"
            value={lowUrls}
            note="No configured rule triggered"
            accent="green"
          />
        </div>

        <div className="panel">
          <div className="panel-heading">
            <div>
              <div className="eyebrow">INVESTIGATION OUTPUT</div>
              <h3>URL Assessment Results</h3>
            </div>
            <span className="record-count">
              {urlResults.length} ANALYSED
            </span>
          </div>

          {urlResults.length ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>URL</th>
                    <th>Risk Indicator</th>
                    <th>Findings</th>
                  </tr>
                </thead>

                <tbody>
                  {urlResults.map((item, index) => (
                    <tr key={`${item.url}-${index}`}>
                      <td className="muted-cell">{index + 1}</td>
                      <td className="url-cell">{item.url || "—"}</td>
                      <td>
                        <RiskBadge risk={item.risk || item.status} />
                      </td>
                      <td>
                        {Array.isArray(item.reasons)
                          ? item.reasons.join(", ")
                          : item.reason || item.findings || "No details returned"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              icon="⌕"
              title="No investigation results yet"
              message="Run an investigation to assess the URLs in your loaded browser history."
            />
          )}
        </div>

        <p className="disclaimer">
          Important: These results are rule-based indicators for manual review.
          They do not prove that a URL is malicious or safe.
        </p>
      </>
    );
  }

  function renderTimeline() {
    return (
      <>
        <SectionHeading
          eyebrow="EVENT RECONSTRUCTION / 04"
          title="Investigation Timeline"
          description="Explore browser visits in chronological order using the available visit timestamps."
        />

        <div className="timeline-toolbar">
          <input
            className="search-input"
            placeholder="⌕  Search timeline..."
            value={timelineSearch}
            onChange={(event) => setTimelineSearch(event.target.value)}
          />

          <select
            className="select-input"
            value={timelineOrder}
            onChange={(event) => setTimelineOrder(event.target.value)}
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
          </select>
        </div>

        <div className="panel timeline-panel">
          <div className="panel-heading">
            <div>
              <div className="eyebrow">CHRONOLOGICAL VIEW</div>
              <h3>Browser Activity Events</h3>
            </div>
            <span className="record-count">
              {timelineData.length} EVENTS
            </span>
          </div>

          {timelineData.length ? (
            <div className="timeline-list">
              {timelineData.map((item, index) => (
                <div
                  className="timeline-event"
                  key={`${item.url}-${index}`}
                >
                  <div className="timeline-marker">
                    <span />
                  </div>

                  <div className="timeline-card">
                    <div className="timeline-date">
                      {item.visit_time ||
                        item.last_visit_time ||
                        "Timestamp unavailable"}
                    </div>
                    <h4>{item.title || "Untitled page"}</h4>
                    <p>{item.url}</p>
                    <span className="timeline-count">
                      Visit count: {item.visit_count ?? "—"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              icon="⌁"
              title="Timeline is waiting for data"
              message="Upload a browser history database to reconstruct its available visit sequence."
            />
          )}
        </div>
      </>
    );
  }

  function renderEvidence() {
    const digest =
      evidenceResult?.sha256_hash ||
      evidenceResult?.sha256 ||
      evidenceResult?.hash ||
      "";

    const fileSizeKB =
      evidenceResult?.file_size_kb ??
      (evidenceResult?.file_size != null
        ? (evidenceResult.file_size / 1024).toFixed(2)
        : null);

    return (
      <>
        <SectionHeading
          eyebrow="EVIDENCE VERIFICATION / 05"
          title="Evidence Integrity"
          description="Calculate a SHA-256 digest for a selected file and display its integrity fingerprint."
        />

        <div className="evidence-hero">
          <div className="evidence-emblem">⬡</div>

          <div>
            <div className="eyebrow">CRYPTOGRAPHIC FINGERPRINT</div>
            <h3>SHA-256 Evidence Hashing</h3>
            <p>
              A file digest can help identify whether two file copies have
              matching contents when their hashes are compared.
            </p>
          </div>

          <div className="algorithm-tag">SHA-256</div>
        </div>

        <div className="panel evidence-panel">
          <div className="panel-heading">
            <div>
              <div className="eyebrow">FILE SELECTION</div>
              <h3>Select Evidence File</h3>
            </div>
            <span className="panel-symbol">⬡</span>
          </div>

          <input
            id="evidence-upload"
            className="file-input"
            type="file"
            onChange={(event) => {
              setEvidenceFile(event.target.files?.[0] || null);
              setEvidenceResult(null);
              setEvidenceError("");
              setCopied(false);
            }}
          />

          <label htmlFor="evidence-upload" className="evidence-dropzone">
            <span className="drop-icon">⇧</span>

            <strong>
              {evidenceFile
                ? evidenceFile.name
                : "Choose a file for hash calculation"}
            </strong>

            <small>
              {evidenceFile
                ? `${(evidenceFile.size / 1024).toFixed(2)} KB selected`
                : "Select any file from your computer"}
            </small>

            <span className="browse-label">Browse files</span>
          </label>

          <button
            className="primary-button hash-button"
            onClick={generateHash}
            disabled={evidenceLoading || !evidenceFile}
          >
            {evidenceLoading
              ? "Calculating SHA-256..."
              : "Generate SHA-256 Hash"}{" "}
            <span>↗</span>
          </button>

          {evidenceError && (
            <div className="error-message">{evidenceError}</div>
          )}
        </div>

        {evidenceResult && (
          <div className="panel hash-result">
            <div className="hash-success">
              <span>✓</span> HASH GENERATED SUCCESSFULLY
            </div>

            <h3>Evidence Fingerprint</h3>

            <div className="hash-meta">
              <div>
                <small>FILE NAME</small>
                <strong>
                  {evidenceResult.file_name ||
                    evidenceFile?.name ||
                    "Selected file"}
                </strong>
              </div>

              <div>
                <small>FILE SIZE</small>
                <strong>
                  {fileSizeKB != null ? `${fileSizeKB} KB` : "—"}
                </strong>
              </div>

              <div>
                <small>ALGORITHM</small>
                <strong>{evidenceResult.algorithm || "SHA-256"}</strong>
              </div>
            </div>

            <div className="digest-label">SHA-256 DIGEST</div>

            <div className="digest-box">
              {digest || "No digest field was returned by the API."}
            </div>

            <button
              className="secondary-button copy-button"
              onClick={copyHash}
              disabled={!digest}
            >
              {copied ? "✓ Copied to clipboard" : "▣ Copy Hash"}
            </button>

            <p className="disclaimer">
              This prototype calculates and displays the digest. It does not
              save hashes or automatically compare files.
            </p>
          </div>
        )}
      </>
    );
  }

  function renderPage() {
    switch (activePage) {
      case "Browser History":
        return renderHistory();
      case "Download Analysis":
        return renderDownloads();
      case "URL Investigation":
        return renderUrlInvestigation();
      case "Timeline":
        return renderTimeline();
      case "Evidence Integrity":
        return renderEvidence();
      default:
        return renderDashboard();
    }
  }

  return (
    <div className="app-shell">
      <div className="background-grid" />

      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">
            <span>W</span>
            <i />
          </div>

          <div className="brand-name">
            WEB<span>TRACE</span>
            <small>FORENSIC INTELLIGENCE</small>
          </div>
        </div>

        <div className="sidebar-section-label">WORKSPACE</div>

        <nav className="side-nav">
          {menuItems.map((item) => (
            <button
              key={item.name}
              className={`nav-item ${
                activePage === item.name ? "active" : ""
              }`}
              onClick={() => {
                setActivePage(item.name);
                setNotice("");
              }}
            >
              <span className="nav-icon">{item.icon}</span>

              <span className="nav-copy">
                <strong>{item.name}</strong>
                <small>{item.subtitle}</small>
              </span>

              {activePage === item.name && (
                <span className="nav-active-line" />
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-status-card">
            <div className="sidebar-status-top">
              <span className="pulse-dot" /> SYSTEM STATUS
            </div>

            <strong>
              {backendStatus === "Connected"
                ? "Backend Connected"
                : backendStatus === "Offline"
                  ? "Backend Offline"
                  : "Checking connection"}
            </strong>

            <small>FastAPI service · Port 8000</small>
          </div>

          <div className="sidebar-footer">
            <span className="footer-shield">⬡</span>

            <span>
              WEBTRACE <b>v1.3.0</b>
              <small>Digital Forensics Prototype</small>
            </span>
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb">
            <span>WORKSPACE</span>
            <b>/</b>
            {activePage.toUpperCase()}
          </div>

          <div className="topbar-right">
            <div className="connection-pill">
              <span
                className={`status-light ${
                  backendStatus === "Connected" ? "green" : ""
                }`}
              />
              {backendStatus}
            </div>

            <div className="topbar-avatar">W</div>
          </div>
        </header>

        <div className="page-content">
          {renderPage()}

          <footer className="page-footer">
            <span>WEBTRACE DIGITAL FORENSICS PLATFORM</span>
            <span>
              FOR EDUCATIONAL AND AUTHORISED INVESTIGATION USE
            </span>
          </footer>
        </div>
      </main>
    </div>
  );
}

