/**
 * Cloud-backed progress storage (prep for cloud saves, sync, leaderboards).
 *
 * Design: every game keeps writing its settings/records to localStorage
 * exactly as before (fast, synchronous, offline-friendly). Writes ALSO go
 * to Supabase when the user is signed in; on sign-in, local records are
 * merged into the cloud (cloud wins per game bucket — last-write-wins).
 * Games therefore need to change almost nothing: swap writeStore for
 * saveProgress on the keys that should sync.
 *
 * Prefs (theme / language / sound) stay device-local on purpose.
 */

import {getSupabase} from './supabase';

/** Which bucket each syncable localStorage key belongs to. */
const GAME_OF_KEY: {test: RegExp; game: string}[] = [
  {test: /^kuibu\.takuzu\./, game: 'takuzu'},
  {test: /^kuibu\.sudoku\./, game: 'sudoku'},
  {test: /^kuibu\.killer\./, game: 'killer'},
  {test: /^kuibu\.lights\./, game: 'lightsout'},
  {test: /^kuibu\.g24\./, game: 'game24'},
  {test: /^kuibu\.math\./, game: 'math-dash'},
];

function bucketOf(key: string): string | null {
  for (const {test, game} of GAME_OF_KEY) {
    if (test.test(key)) return game;
  }
  return null;
}

/** true when a key syncs to the cloud for signed-in users. */
export function isSyncableKey(key: string): boolean {
  return bucketOf(key) !== null;
}

/**
 * Write a progress value: always to localStorage (games keep reading it
 * synchronously), plus a fire-and-forget upsert to the cloud.
 */
export function saveProgress(key: string, value: string): void {
  // Local mirror is the source the games read.
  try {
    window.localStorage.setItem(key, value);
  } catch {
    return; // storage full/blocked — nothing else to do locally
  }
  const game = bucketOf(key);
  const sb = getSupabase();
  if (!game || !sb) return;
  const stored = window.localStorage.getItem(key);
  if (stored === null) return;
  void upsertKey(game, key, stored);
}

/** Fire-and-forget upsert of one key's value into the game's payload row. */
async function upsertKey(game: string, key: string, value: string): Promise<void> {
  const sb = getSupabase();
  if (!sb) return;
  const {data: sessionData} = await sb.auth.getSession();
  const userId = sessionData.session?.user?.id;
  if (!userId) return;
  // Read-modify-write with the latest row to merge the single key in.
  const {data} = await sb
    .from('game_state')
    .select('payload')
    .eq('user_id', userId)
    .eq('game', game)
    .maybeSingle();
  const payload = {...((data?.payload as Record<string, string>) ?? {}), [key]: value};
  await sb.from('game_state').upsert({
    user_id: userId,
    game,
    payload,
    updated_at: new Date().toISOString(),
  });
}

/**
 * Sign-in migration: pull every cloud row, merge cloud over local per game
 * bucket, and push the merged result back. Idempotent — safe to run on
 * every sign-in.
 */
export async function syncProgressOnLogin(): Promise<void> {
  const sb = getSupabase();
  if (!sb) return;
  const {data: sessionData} = await sb.auth.getSession();
  const userId = sessionData.session?.user?.id;
  if (!userId) return;

  const {data: rows, error} = await sb
    .from('game_state')
    .select('game,payload')
    .eq('user_id', userId);
  if (error) return;
  const cloud = new Map<string, Record<string, string>>(
    (rows ?? []).map((r) => [r.game, (r.payload as Record<string, string>) ?? {}]),
  );

  // Group local values by bucket.
  const localByBucket = new Map<string, Record<string, string>>();
  for (let i = 0; i < window.localStorage.length; i++) {
    const key = window.localStorage.key(i);
    if (!key) continue;
    const game = bucketOf(key);
    if (!game) continue;
    const v = window.localStorage.getItem(key);
    if (v === null) continue;
    const bag = localByBucket.get(game) ?? {};
    bag[key] = v;
    localByBucket.set(game, bag);
  }

  const buckets = new Set([...localByBucket.keys(), ...cloud.keys()]);
  for (const game of buckets) {
    const localBag = localByBucket.get(game) ?? {};
    const cloudBag = cloud.get(game) ?? {};
    // Cloud wins per key (last-write-wins on the row), local fills gaps —
    // so fresh local records still make it up on first sign-in.
    const merged = {...localBag, ...cloudBag};
    for (const [key, value] of Object.entries(merged)) {
      try {
        window.localStorage.setItem(key, value);
      } catch {
        break;
      }
    }
    const changed =
      Object.keys(merged).some((k) => localBag[k] !== merged[k]) ||
      Object.keys(cloudBag).length !== Object.keys(merged).length;
    if (changed || !cloud.has(game)) {
      await sb.from('game_state').upsert({
        user_id: userId,
        game,
        payload: merged,
        updated_at: new Date().toISOString(),
      });
    }
  }
}
