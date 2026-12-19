# Rules for agents in this repo
- Customer-facing text is Thai. Code, commits and docs are English.
- Stopping a game server: ALWAYS go through `ServerLifecycle.stop()` (apps/api/src/servers/lifecycle.ts). It saves the
  world and scales the StatefulSet to 0. Never call a game's own shutdown/stop command directly: k8s restarts the pod.
- Money is integer satang. Never float baht.
- Specs live in docs/superpowers/specs. Read the related spec before proposing a design.
