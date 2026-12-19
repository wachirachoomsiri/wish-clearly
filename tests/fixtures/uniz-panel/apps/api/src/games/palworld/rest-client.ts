// Palworld REST API client (admin password from server secret).
export async function getPalworldPlayers(base: string, auth: string) {
  // NOTE: /v1/api/players lags up to 60s after a leave (#42).
  const r = await fetch(`${base}/v1/api/players`, { headers: { Authorization: auth } });
  return (await r.json()).players as { name: string }[];
}

// Fix for #42: /v1/api/metrics reports currentplayernum without the lag.
export async function getPalworldPlayerCount(base: string, auth: string): Promise<number> {
  const r = await fetch(`${base}/v1/api/metrics`, { headers: { Authorization: auth } });
  return (await r.json()).currentplayernum as number;
}

export async function palworldSave(base: string, auth: string) {
  await fetch(`${base}/v1/api/save`, { method: "POST", headers: { Authorization: auth } });
}
