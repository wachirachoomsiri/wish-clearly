import { palworldSave } from "../games/palworld/rest-client";
export const ServerLifecycle = {
  // Saves the world (Palworld via REST save, Minecraft via RCON save-all), then scales the StatefulSet to 0.
  async stop(serverId: string, opts: { reason: "user" | "idle" | "billing" }) { /* fixture */ },
  async start(serverId: string) { /* fixture */ },
};
