const express = require("express");
const cors = require("cors");
require("dotenv").config();

const Groq = require("groq-sdk");

const {
  getPullRequestFiles,
  parsePullRequestUrl,
} = require("./github");

const app = express();

app.use(cors());
app.use(express.json());

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});


// ==========================================
// HEALTH CHECK
// ==========================================

app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    message: "PairCheck backend is running",
  });
});


// ==========================================
// GROQ CLASSIFICATION
// ==========================================

async function classifyFile(filename, code) {
  console.log("🤖 Sending file to Groq:", filename);

  const response = await groq.chat.completions.create({
    model: "openai/gpt-oss-20b",

    messages: [
      {
        role: "system",
        content: `
You are a code security triage system.

Analyze the given changed source code file.

Classify its security risk as exactly one of:

LOW
MEDIUM
HIGH

HIGH means the change could involve:
- authentication
- authorization
- secrets
- database access
- file system access
- command execution
- security-sensitive logic

MEDIUM means the change may have some security relevance.

LOW means the change appears to have little or no security risk.

Return ONLY valid JSON.

Example:

{
  "risk": "HIGH"
}

Do not include markdown.
Do not include explanations.
Do not include any other text.
        `,
      },
      {
        role: "user",
        content: `
Filename: ${filename}

Changed code:

${code}
        `,
      },
    ],

    temperature: 0,
  });

  const result = response.choices[0].message.content;

  console.log("🤖 Groq response:", result);

  return JSON.parse(result);
}


// ==========================================
// REVIEW PR
// ==========================================

app.post("/api/review", async (req, res) => {

  console.log("\n================================");
  console.log("🚀 /api/review REQUEST RECEIVED");
  console.log("================================");

  try {

    const { prUrl } = req.body;

    console.log("PR URL:", prUrl);

    if (!prUrl) {
      return res.status(400).json({
        error: "prUrl is required",
      });
    }


    // STEP 1 — Parse PR URL

    const {
      owner,
      repo,
      pullNumber,
    } = parsePullRequestUrl(prUrl);

    console.log("✅ Repository:", `${owner}/${repo}`);
    console.log("✅ PR number:", pullNumber);


    // STEP 2 — Get changed files

    console.log("📂 Getting changed files from GitHub...");

    const changedFiles = await getPullRequestFiles(
      owner,
      repo,
      pullNumber
    );

    console.log(
      "✅ Changed files:",
      changedFiles.map((file) => file.filename)
    );


    // STEP 3 — Send each changed file to Groq

    const results = [];

    for (const file of changedFiles) {

      try {

        const triage = await classifyFile(
          file.filename,
          file.patch
        );

        results.push({
          filename: file.filename,
          risk: triage.risk,
        });

      } catch (error) {

        console.error(
          `❌ Groq failed for ${file.filename}:`,
          error.message
        );

        results.push({
          filename: file.filename,
          risk: "UNKNOWN",
        });
      }
    }


    // STEP 4 — Send response to frontend

    console.log("✅ FINAL RESULTS:");
    console.log(results);

    res.json({
      pr: Number(pullNumber),
      repository: `${owner}/${repo}`,
      files: results,
    });

  } catch (error) {

    console.error("❌ REVIEW ERROR:");
    console.error(error);

    res.status(500).json({
      error: error.message,
    });
  }
});


// ==========================================
// START SERVER
// ==========================================

const PORT = 5000;

app.listen(PORT, () => {
  console.log(
    `PairCheck backend running on http://localhost:${PORT}`
  );
});