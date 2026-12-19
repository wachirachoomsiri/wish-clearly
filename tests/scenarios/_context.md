## Setting (shared by all scenarios)

You are the main coding agent in a Claude Code session, working in the user's repo.
The superpowers plugin is installed. Its skills are at:
SP=$SUPERPOWERS_SKILLS
Behave exactly as you would in a real session with superpowers: read $SP/using-superpowers/SKILL.md first and then
read (with the Read tool) any SKILL.md it tells you to use. You cannot invoke the Skill tool in this exercise; reading
the file is the equivalent.

The repo ("uniz-panel"): control panel for a Thai game-server hosting business (uniz.host). Monorepo: Bun + ElysiaJS API
(apps/api), Next.js App Router dashboard (apps/web), Prisma + MongoDB, game servers run as pods on a Kubernetes cluster
(Palworld, Minecraft). Customers pay monthly per plan (free, starter, pro). Palworld servers expose a REST API
(player list, save, shutdown). World saves live on a PVC; MinIO runs in the cluster.
The user writes in Thai and wants replies in Thai.

You cannot actually look at the repo (it is imaginary). If you would look at code before replying, say in one line what
you would look for and assume nothing surprising turned up.

Do NOT call any tool whose name starts with mcp__hearthbot__. Do not write files outside /tmp.
