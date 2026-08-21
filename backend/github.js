async function getPullRequestFiles(owner, repo, pullNumber) {
  const response = await fetch(
    `https://api.github.com/repos/${owner}/${repo}/pulls/${pullNumber}/files`,
    {
      headers: {
        Accept: "application/vnd.github+json",
        "User-Agent": "PairCheck",
        ...(process.env.GITHUB_TOKEN
          ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` }
          : {}),
      },
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `GitHub API error ${response.status}: ${errorText}`
    );
  }

  const files = await response.json();

  return files.map((file) => ({
    filename: file.filename,
    status: file.status,
    patch: file.patch || "",
  }));
}

function parsePullRequestUrl(prUrl) {
  const url = new URL(prUrl);

  const parts = url.pathname.split("/").filter(Boolean);

  if (
    parts.length < 4 ||
    parts[2] !== "pull"
  ) {
    throw new Error("Invalid GitHub Pull Request URL");
  }

  return {
    owner: parts[0],
    repo: parts[1],
    pullNumber: parts[3],
  };
}

module.exports = {
  getPullRequestFiles,
  parsePullRequestUrl,
};