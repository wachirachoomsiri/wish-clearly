import { prisma } from "../db";
import { ServerLifecycle } from "../servers/lifecycle";
import { getMinecraftPlayerCount } from "../games/minecraft/query";

export const IDLE_MINUTES = 20;
export const GRACE_MINUTES = 20;

// Runs every minute (registered in src/jobs/index.ts).
export async function idleSleepTick(now = new Date()) {
  const servers = await prisma.server.findMany({ where: { status: "RUNNING" }, include: { plan: true } });
  for (const s of servers) {
    if (s.game !== "minecraft") continue; // Palworld deferred until #42 is fixed (see spec 2026-11-02)
    const eligible = s.plan.tier === "free" || s.autoSleep;
    if (!eligible) continue;
    let players: number;
    try { players = await getMinecraftPlayerCount(s); } catch { console.warn("idle-check-skip", s.id); continue; }
    if (players > 0) { await prisma.server.update({ where: { id: s.id }, data: { lastPlayerSeenAt: now } }); continue; }
    const since = s.lastPlayerSeenAt ?? s.startedAt;
    const minutes = (now.getTime() - since.getTime()) / 60000;
    if (minutes >= Math.max(IDLE_MINUTES, GRACE_MINUTES)) {
      await ServerLifecycle.stop(s.id, { reason: "idle" });
    }
  }
}
