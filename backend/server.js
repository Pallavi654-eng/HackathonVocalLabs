const express = require("express");
const cors = require("cors");
require("dotenv").config();

const Groq = require("groq-sdk");
const Anthropic = require("@anthropic-ai/sdk");

const {
  getPullRequestFiles,
  parsePullRequestUrl,
} = require("./github");

const { saveReview } = require("./supabase");

const app = express();

app.use(cors());
app.use(express.json());


// ==========================================
// AI CLIENTS
// ==========================================

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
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
// STAGE 3 — GROQ CLASSIFICATION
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
// STAGE 4 — CLAUDE DEEP REVIEW
// ==========================================

async function reviewWithClaude(filename, code) {
  console.log("🧠 Sending HIGH-risk file to Claude:", filename);

  const response = await anthropic.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 1500,

    system: `
You are a senior application security reviewer.

Perform a deeper security review of the provided HIGH-risk changed file.

Look specifically for:
- authentication vulnerabilities
- authorization problems
- exposed secrets
- insecure database access
- command injection
- path traversal
- unsafe file system operations
- insecure network requests
- input validation problems
- other serious security vulnerabilities

Return ONLY valid JSON in this format:

{
  "severity": "HIGH",
  "summary": "Short explanation of the security concern",
  "recommendation": "Short explanation of how to fix it"
}

Do not use markdown.
Do not include any text outside the JSON.
    `,

    messages: [
      {
        role: "user",
        content: `
Filename: ${filename}

Changed code:

${code}
        `,
      },
    ],
  });

  const result = response.content[0].text;

  console.log("🧠 Claude response:", result);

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


    // ==========================================
    // STEP 1 — Parse PR URL
    // ==========================================

    const {
      owner,
      repo,
      pullNumber,
    } = parsePullRequestUrl(prUrl);

    console.log("✅ Repository:", `${owner}/${repo}`);
    console.log("✅ PR number:", pullNumber);


    // ==========================================
    // STEP 2 — Get changed files from GitHub
    // ==========================================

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


    // ==========================================
    // STEP 3 — Send each changed file to Groq
    // ==========================================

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


    // ==========================================
    // STEP 4 — FILTER HIGH-RISK FILES
    // ==========================================

    const riskyFiles = changedFiles.filter((file) => {

      const result = results.find(
        (item) => item.filename === file.filename
      );

      return result && result.risk === "HIGH";
    });

    console.log(
      "🚨 HIGH-risk files:",
      riskyFiles.map((file) => file.filename)
    );


    // ==========================================
    // STEP 5 — SEND ONLY HIGH-RISK FILES TO CLAUDE
    // ==========================================

    for (const file of riskyFiles) {

      try {

        const claudeReview = await reviewWithClaude(
          file.filename,
          file.patch
        );

        const result = results.find(
          (item) => item.filename === file.filename
        );

        if (result) {
          result.claudeReview = claudeReview;
        }

      } catch (error) {

        console.error(
          `❌ Claude failed for ${file.filename}:`,
          error.message
        );

        const result = results.find(
          (item) => item.filename === file.filename
        );

        if (result) {
          result.claudeReview = {
            error: error.message,
          };
        }
      }
    }


    // ==========================================
    // STEP 6 — SAVE RESULTS TO SUPABASE
    // ==========================================

    console.log("💾 Saving results to Supabase...");

    for (const result of results) {

      let finding = "";
      let evidence = "";
      let model = "Groq";
      let cost = 0;

      // If Claude was called for this file
      if (result.claudeReview) {

        model = "Groq + Claude";

        if (result.claudeReview.error) {

          finding = result.claudeReview.error;

        } else {

          finding =
            result.claudeReview.summary || "";

          evidence =
            result.claudeReview.recommendation || "";
        }
      }

      await saveReview({
        pr_number: Number(pullNumber),
        repository: `${owner}/${repo}`,
        filename: result.filename,
        risk: result.risk,
        model: model,
        finding: finding,
        evidence: evidence,
        cost: cost,
      });
    }

    console.log("✅ Results saved to Supabase");


    // ==========================================
    // STEP 7 — SEND FINAL RESPONSE TO FRONTEND
    // ==========================================

    console.log("✅ FINAL RESULTS:");
    console.dir(results, { depth: null });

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

const PORT = process.env.PORT || 5000;

app.listen(PORT, "0.0.0.0", () => {
  console.log(
    `PairCheck backend running on port ${PORT}`
  );
});