// Cloudflare Worker that starts the "Update data and publish" GitHub workflow
// on a reliable schedule. GitHub's own cron is best-effort on free accounts and
// often skips runs; Cloudflare Cron Triggers fire on time.
//
// Secret needed (set with `npx wrangler secret put GITHUB_TOKEN`): a fine-grained
// GitHub token with access to this repository only and "Actions: read and write".

const REPO = "markyy8/PoliTruths";
const WORKFLOW = "update.yml";

async function dispatch(env) {
  const res = await fetch(
    `https://api.github.com/repos/${REPO}/actions/workflows/${WORKFLOW}/dispatches`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.GITHUB_TOKEN}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "dichovshecho-scheduler",
      },
      body: JSON.stringify({ ref: "main" }),
    },
  );
  if (res.status !== 204) {
    // Shows up in the Worker's logs in the Cloudflare dashboard.
    throw new Error(`GitHub answered ${res.status}: ${await res.text()}`);
  }
  console.log("Workflow dispatched");
}

export default {
  async scheduled(event, env, ctx) {
    ctx.waitUntil(dispatch(env));
  },
};
