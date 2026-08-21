import { useState } from "react";

function App() {
  const [prUrl, setPrUrl] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const reviewPullRequest = async () => {
    setLoading(true);
    setResults([]);
    setError("");

    try {
      const response = await fetch(
        "http://localhost:5000/api/review",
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

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Review failed");
      }

      setResults(data.files);

    } catch (error) {
      console.error(error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h1>PairCheck - Code Review</h1>

      <p>AI-powered Pull Request review</p>

      <input
        type="text"
        placeholder="Enter GitHub PR URL"
        value={prUrl}
        onChange={(e) => setPrUrl(e.target.value)}
        style={{
          width: "500px",
          padding: "10px",
        }}
      />

      <button
        onClick={reviewPullRequest}
        disabled={loading || !prUrl}
        style={{
          marginLeft: "10px",
          padding: "10px",
        }}
      >
        {loading ? "Reviewing..." : "Review PR"}
      </button>

      {error && (
        <p style={{ color: "red" }}>
          {error}
        </p>
      )}

      {results.length > 0 && (
        <div>
          <h2>PR Review Results</h2>

          {results.map((file) => (
            <div key={file.filename}>
              <strong>{file.filename}</strong>

              {" → "}

              <span>{file.risk}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default App;