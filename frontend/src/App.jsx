import { useState } from "react";

function App() {
  const [prUrl, setPrUrl] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [repository, setRepository] = useState("");
  const [prNumber, setPrNumber] = useState(null);

  const reviewPullRequest = async () => {
    setLoading(true);
    setResults([]);
    setError("");

    try {
      const response = await fetch(
        "https://paircheck-backend.onrender.com/api/review",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            prUrl: prUrl,
          }),
        }
      );

      const text = await response.text();

console.log("STATUS:", response.status);
console.log("RESPONSE:", text);

let data;

try {
  data = JSON.parse(text);
} catch {
  throw new Error(
    `Backend returned non-JSON response: ${text.substring(0, 200)}`
  );
}

if (!response.ok) {
  throw new Error(data.error || "Review failed");
}

      if (!response.ok) {
        throw new Error(data.error || "Review failed");
      }

      setResults(data.files || []);
      setRepository(data.repository || "");
      setPrNumber(data.pr || null);
    } catch (error) {
      console.error(error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const getRiskColor = (risk) => {
    if (risk === "HIGH") return "#f43f5e";
    if (risk === "MEDIUM") return "#f59e0b";
    if (risk === "LOW") return "#22c55e";
    return "#94a3b8";
  };

  const getRiskBackground = (risk) => {
    if (risk === "HIGH") return "rgba(244, 63, 94, 0.12)";
    if (risk === "MEDIUM") return "rgba(245, 158, 11, 0.12)";
    if (risk === "LOW") return "rgba(34, 197, 94, 0.12)";
    return "rgba(148, 163, 184, 0.12)";
  };

  const getRiskEmoji = (risk) => {
    if (risk === "HIGH") return "🔴";
    if (risk === "MEDIUM") return "🟡";
    if (risk === "LOW") return "🟢";
    return "⚪";
  };

  const highCount = results.filter(
    (file) => file.risk === "HIGH"
  ).length;

  const mediumCount = results.filter(
    (file) => file.risk === "MEDIUM"
  ).length;

  const lowCount = results.filter(
    (file) => file.risk === "LOW"
  ).length;

  return (
    <div
      style={{
        minHeight: "100vh",
        background:
          "radial-gradient(circle at top, #172554 0%, #0f172a 35%, #020617 100%)",
        color: "#e2e8f0",
        fontFamily:
          "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
        padding: "50px 20px",
      }}
    >
      <div
        style={{
          maxWidth: "1000px",
          margin: "0 auto",
        }}
      >
        {/* ================= HEADER ================= */}

        <div
          style={{
            textAlign: "center",
            marginBottom: "45px",
          }}
        >
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              background: "rgba(59, 130, 246, 0.12)",
              border: "1px solid rgba(96, 165, 250, 0.25)",
              color: "#60a5fa",
              padding: "7px 14px",
              borderRadius: "999px",
              fontSize: "13px",
              fontWeight: "600",
              marginBottom: "18px",
            }}
          >
            🛡️ AI SECURITY REVIEW
          </div>

          <h1
            style={{
              margin: 0,
              fontSize: "52px",
              fontWeight: "800",
              letterSpacing: "-2px",
              color: "#f8fafc",
            }}
          >
            Pair<span style={{ color: "#60a5fa" }}>Check</span>
          </h1>

          <p
            style={{
              marginTop: "12px",
              marginBottom: 0,
              fontSize: "18px",
              color: "#94a3b8",
            }}
          >
            AI-powered Pull Request security review
          </p>

          <p
            style={{
              marginTop: "8px",
              fontSize: "14px",
              color: "#64748b",
            }}
          >
            GitHub → Groq → Claude → Evidence
          </p>
        </div>

        {/* ================= INPUT CARD ================= */}

        <div
          style={{
            background: "rgba(15, 23, 42, 0.85)",
            border: "1px solid #1e293b",
            borderRadius: "16px",
            padding: "28px",
            marginBottom: "28px",
            boxShadow: "0 20px 50px rgba(0,0,0,0.25)",
          }}
        >
          <label
            style={{
              display: "block",
              fontSize: "14px",
              fontWeight: "600",
              color: "#cbd5e1",
              marginBottom: "10px",
            }}
          >
            GitHub Pull Request
          </label>

          <div
            style={{
              display: "flex",
              gap: "12px",
              flexWrap: "wrap",
            }}
          >
            <input
              type="text"
              placeholder="https://github.com/owner/repository/pull/1"
              value={prUrl}
              onChange={(e) => setPrUrl(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && prUrl && !loading) {
                  reviewPullRequest();
                }
              }}
              style={{
                flex: 1,
                minWidth: "250px",
                padding: "14px 16px",
                background: "#020617",
                color: "#f8fafc",
                border: "1px solid #334155",
                borderRadius: "10px",
                fontSize: "14px",
                outline: "none",
                boxSizing: "border-box",
              }}
            />

            <button
              onClick={reviewPullRequest}
              disabled={loading || !prUrl}
              style={{
                padding: "14px 24px",
                border: "none",
                borderRadius: "10px",
                background:
                  loading || !prUrl
                    ? "#334155"
                    : "linear-gradient(135deg, #2563eb, #4f46e5)",
                color: "white",
                cursor:
                  loading || !prUrl
                    ? "not-allowed"
                    : "pointer",
                fontWeight: "700",
                fontSize: "14px",
                minWidth: "130px",
              }}
            >
              {loading ? "⏳ Reviewing..." : "🔍 Review PR"}
            </button>
          </div>

          {error && (
            <div
              style={{
                marginTop: "16px",
                padding: "12px 14px",
                borderRadius: "8px",
                background: "rgba(244, 63, 94, 0.1)",
                border: "1px solid rgba(244, 63, 94, 0.25)",
                color: "#fb7185",
                fontSize: "14px",
              }}
            >
              ⚠️ {error}
            </div>
          )}
        </div>

        {/* ================= LOADING ================= */}

        {loading && (
          <div
            style={{
              textAlign: "center",
              padding: "40px",
              color: "#94a3b8",
            }}
          >
            <div
              style={{
                fontSize: "30px",
                marginBottom: "12px",
              }}
            >
              🔎
            </div>

            <strong
              style={{
                color: "#e2e8f0",
              }}
            >
              Analyzing Pull Request...
            </strong>

            <p
              style={{
                fontSize: "14px",
                marginTop: "8px",
              }}
            >
              Fetching changed files and running security triage.
            </p>
          </div>
        )}

        {/* ================= RESULTS ================= */}

        {results.length > 0 && (
          <div>
            {/* PR SUMMARY */}

            <div
              style={{
                background: "rgba(15, 23, 42, 0.85)",
                border: "1px solid #1e293b",
                borderRadius: "16px",
                padding: "26px",
                marginBottom: "20px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "20px",
                  flexWrap: "wrap",
                }}
              >
                <div>
                  <p
                    style={{
                      margin: 0,
                      color: "#64748b",
                      fontSize: "12px",
                      textTransform: "uppercase",
                      letterSpacing: "1px",
                    }}
                  >
                    Pull Request
                  </p>

                  <h2
                    style={{
                      margin: "5px 0",
                      color: "#f8fafc",
                      fontSize: "22px",
                    }}
                  >
                    PR #{prNumber}
                  </h2>

                  <p
                    style={{
                      margin: 0,
                      color: "#94a3b8",
                      fontFamily: "monospace",
                      fontSize: "14px",
                    }}
                  >
                    {repository}
                  </p>
                </div>

                <div
                  style={{
                    background: "#020617",
                    border: "1px solid #1e293b",
                    padding: "12px 18px",
                    borderRadius: "10px",
                    color: "#cbd5e1",
                    fontSize: "14px",
                  }}
                >
                  📁 {results.length} files changed
                </div>
              </div>

              {/* RISK SUMMARY */}

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns:
                    "repeat(auto-fit, minmax(140px, 1fr))",
                  gap: "12px",
                  marginTop: "22px",
                }}
              >
                <div
                  style={{
                    background: "rgba(244, 63, 94, 0.08)",
                    border: "1px solid rgba(244, 63, 94, 0.18)",
                    padding: "15px",
                    borderRadius: "10px",
                  }}
                >
                  <div
                    style={{
                      color: "#fb7185",
                      fontSize: "12px",
                      fontWeight: "600",
                    }}
                  >
                    HIGH RISK
                  </div>

                  <div
                    style={{
                      color: "#f8fafc",
                      fontSize: "24px",
                      fontWeight: "700",
                      marginTop: "4px",
                    }}
                  >
                    {highCount}
                  </div>
                </div>

                <div
                  style={{
                    background: "rgba(245, 158, 11, 0.08)",
                    border: "1px solid rgba(245, 158, 11, 0.18)",
                    padding: "15px",
                    borderRadius: "10px",
                  }}
                >
                  <div
                    style={{
                      color: "#fbbf24",
                      fontSize: "12px",
                      fontWeight: "600",
                    }}
                  >
                    MEDIUM RISK
                  </div>

                  <div
                    style={{
                      color: "#f8fafc",
                      fontSize: "24px",
                      fontWeight: "700",
                      marginTop: "4px",
                    }}
                  >
                    {mediumCount}
                  </div>
                </div>

                <div
                  style={{
                    background: "rgba(34, 197, 94, 0.08)",
                    border: "1px solid rgba(34, 197, 94, 0.18)",
                    padding: "15px",
                    borderRadius: "10px",
                  }}
                >
                  <div
                    style={{
                      color: "#4ade80",
                      fontSize: "12px",
                      fontWeight: "600",
                    }}
                  >
                    LOW RISK
                  </div>

                  <div
                    style={{
                      color: "#f8fafc",
                      fontSize: "24px",
                      fontWeight: "700",
                      marginTop: "4px",
                    }}
                  >
                    {lowCount}
                  </div>
                </div>
              </div>
            </div>

            {/* SECTION TITLE */}

            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: "14px",
              }}
            >
              <h2
                style={{
                  margin: 0,
                  fontSize: "18px",
                  color: "#f8fafc",
                }}
              >
                Security Findings
              </h2>

              <span
                style={{
                  fontSize: "13px",
                  color: "#64748b",
                }}
              >
                AI triage results
              </span>
            </div>

            {/* FILE CARDS */}

            {results.map((file) => (
              <div
                key={file.filename}
                style={{
                  background: "#0f172a",
                  border: "1px solid #1e293b",
                  borderLeft: `4px solid ${getRiskColor(
                    file.risk
                  )}`,
                  borderRadius: "12px",
                  padding: "22px",
                  marginBottom: "12px",
                  boxShadow:
                    "0 8px 25px rgba(0,0,0,0.18)",
                }}
              >
                {/* FILE HEADER */}

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "15px",
                    flexWrap: "wrap",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                    }}
                  >
                    <span
                      style={{
                        color: "#64748b",
                      }}
                    >
                      📄
                    </span>

                    <span
                      style={{
                        fontFamily:
                          "'SFMono-Regular', Consolas, monospace",
                        color: "#e2e8f0",
                        fontSize: "14px",
                      }}
                    >
                      {file.filename}
                    </span>
                  </div>

                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                      padding: "6px 11px",
                      borderRadius: "999px",
                      background: getRiskBackground(
                        file.risk
                      ),
                      color: getRiskColor(file.risk),
                      fontWeight: "700",
                      fontSize: "12px",
                      border: `1px solid ${getRiskColor(
                        file.risk
                      )}33`,
                    }}
                  >
                    {getRiskEmoji(file.risk)} {file.risk}
                  </span>
                </div>

                {/* HIGH RISK DETAILS */}

                {file.risk === "HIGH" && (
                  <div
                    style={{
                      marginTop: "18px",
                      background:
                        "rgba(244, 63, 94, 0.06)",
                      border:
                        "1px solid rgba(244, 63, 94, 0.18)",
                      borderRadius: "10px",
                      padding: "18px",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        color: "#fb7185",
                        fontWeight: "700",
                        fontSize: "14px",
                      }}
                    >
                      🚨 Security issue detected
                    </div>

                    {file.claudeReview?.error ? (
                      <div
                        style={{
                          marginTop: "12px",
                        }}
                      >
                        <p
                          style={{
                            margin: "0 0 8px",
                            color: "#cbd5e1",
                            fontSize: "14px",
                            lineHeight: "1.6",
                          }}
                        >
                          Groq classified this file as HIGH
                          risk and sent it to Claude for
                          deeper analysis.
                        </p>

                        <div
                          style={{
                            padding: "10px 12px",
                            background: "#020617",
                            borderRadius: "7px",
                            color: "#f59e0b",
                            fontSize: "12px",
                          }}
                        >
                          ⚠️ Detailed Claude analysis is
                          currently unavailable because
                          the Anthropic API account has
                          insufficient credits.
                        </div>
                      </div>
                    ) : file.claudeReview ? (
                      <div
                        style={{
                          marginTop: "15px",
                        }}
                      >
                        <div
                          style={{
                            color: "#94a3b8",
                            fontSize: "12px",
                            textTransform: "uppercase",
                            marginBottom: "7px",
                          }}
                        >
                          Claude Analysis
                        </div>

                        <div
                          style={{
                            color: "#e2e8f0",
                            fontSize: "14px",
                            lineHeight: "1.6",
                          }}
                        >
                          {typeof file.claudeReview ===
                          "string"
                            ? file.claudeReview
                            : file.claudeReview.summary ||
                              JSON.stringify(
                                file.claudeReview
                              )}
                        </div>
                      </div>
                    ) : (
                      <p
                        style={{
                          marginBottom: 0,
                          marginTop: "10px",
                          color: "#94a3b8",
                          fontSize: "14px",
                        }}
                      >
                        This file requires detailed
                        security analysis.
                      </p>
                    )}
                  </div>
                )}

                {/* MEDIUM */}

                {file.risk === "MEDIUM" && (
                  <div
                    style={{
                      marginTop: "14px",
                      color: "#fbbf24",
                      fontSize: "13px",
                    }}
                  >
                    ⚠️ This file contains potentially
                    security-relevant changes and should
                    be reviewed.
                  </div>
                )}

                {/* LOW */}

                {file.risk === "LOW" && (
                  <div
                    style={{
                      marginTop: "14px",
                      color: "#4ade80",
                      fontSize: "13px",
                    }}
                  >
                    ✓ No significant security risk detected
                    by the triage system.
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* ================= FOOTER ================= */}

        <div
          style={{
            textAlign: "center",
            marginTop: "45px",
            color: "#475569",
            fontSize: "12px",
          }}
        >
          PairCheck • AI-powered secure code review
        </div>
      </div>
    </div>
  );
}

export default App;