# uniz-panel
Control panel for uniz.host (Thai game-server hosting). Customers rent Palworld and Minecraft servers by monthly plan.
- apps/api: Bun + ElysiaJS API, Prisma (MongoDB), background jobs in src/jobs
- apps/web: Next.js App Router dashboard (Thai UI)
Game servers run as StatefulSets (1 replica) on our k8s cluster; world data on PVCs.
