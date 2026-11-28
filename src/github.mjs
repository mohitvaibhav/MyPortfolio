import { sql, fail } from "./data.mjs";
export async function githubDetails(env, id) {
  const calendar = id === "contributions";
  const query = calendar
    ? "SELECT e.content FROM published_entries e JOIN published_sections s ON s.id=e.section_id WHERE s.kind='profile' LIMIT 1"
    : "SELECT e.content FROM published_entries e JOIN published_sections s ON s.id=e.section_id WHERE s.kind='projects' AND e.id=?";
  const row = await sql(env.DB, query, ...(calendar ? [] : [id])).first();
  const value = row && JSON.parse(row.content).github;
  if (!value) fail(404, "No GitHub link is published.");
  const path = new URL(value),
    parts = path.pathname.replace(/^\/|\/$/g, "").split("/");
  if (
    path.hostname !== "github.com" ||
    parts.length !== (calendar ? 1 : 2) ||
    !parts.every((p) => /^[a-zA-Z0-9][a-zA-Z0-9_.-]*$/.test(p))
  )
    fail(400, "Publish a GitHub profile or repository address.");
  const key = "github:" + parts.join("/"),
    cached = await sql(
      env.DB,
      "SELECT value FROM app_state WHERE key=?",
      key,
    ).first();
  if (cached) {
    const v = JSON.parse(cached.value);
    if (v.until > Date.now()) return v.data;
  }
  const headers = {
    "User-Agent": "Forma-Portfolio",
    Accept: "application/vnd.github+json",
  };
  let response, result;
  if (calendar) {
    if (!env.GITHUB_READ_TOKEN)
      fail(503, "The contribution calendar is awaiting owner configuration.");
    response = await fetch("https://api.github.com/graphql", {
      method: "POST",
      headers: {
        ...headers,
        "Content-Type": "application/json",
        Authorization: "Bearer " + env.GITHUB_READ_TOKEN,
      },
      body: JSON.stringify({
        query:
          "query($login:String!){user(login:$login){contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}}}}",
        variables: { login: parts[0] },
      }),
      signal: AbortSignal.timeout(6000),
    });
    if (response.ok) {
      const c = (await response.json()).data?.user?.contributionsCollection
        ?.contributionCalendar;
      if (c)
        result = {
          total: c.totalContributions,
          days: c.weeks
            .flatMap((w) => w.contributionDays)
            .map((d) => ({ date: d.date, count: d.contributionCount })),
        };
    }
  } else {
    response = await fetch("https://api.github.com/repos/" + parts.join("/"), {
      headers,
      signal: AbortSignal.timeout(6000),
    });
    if (response.ok) {
      const r = await response.json();
      result = {
        stars: r.stargazers_count,
        forks: r.forks_count,
        language: r.language,
        updated: r.pushed_at?.slice(0, 10),
      };
    }
  }
  if (!result)
    fail(
      503,
      "GitHub data is temporarily unavailable. The GitHub link remains available.",
    );
  await sql(
    env.DB,
    "INSERT INTO app_state VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",
    key,
    JSON.stringify({ until: Date.now() + 3600000, data: result }),
  ).run();
  return result;
}
