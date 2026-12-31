import { z } from 'zod';
import type {
  AuditMetricsData,
  CadMapData,
  LeaguePrecedentData,
  ManifestData,
  TeamBriefData,
} from '../types/schema';

const SVG_PATH_ALLOWLIST = /^[MLHVZ0-9.,\s-]+$/i;

const safePathString = z.string().refine((val) => val === '' || SVG_PATH_ALLOWLIST.test(val), {
  message: 'Rejected unsafe SVG path payload',
});

const cadMapSchema = z.object({
  map_name: z.string(),
  display_name: z.string(),
  viewbox: z.string(),
  site_count: z.number(),
  is_three_site: z.boolean(),
  valid_games: z.number(),
  observed_corridors_only: z.boolean(),
  transform: z.object({
    x_multiplier: z.number(),
    y_multiplier: z.number(),
    x_scalar_to_add: z.number(),
    y_scalar_to_add: z.number(),
  }),
  floor_paths: z.array(safePathString),
  pillar_paths: z.array(safePathString),
  corridor_paths: z.array(safePathString),
  site_hulls: z.array(
    z.object({
      id: z.string(),
      label: z.string(),
      d: safePathString,
      cx: z.number(),
      cy: z.number(),
      plant_count: z.number(),
    }),
  ),
  barrier_paths: z.array(safePathString),
  sector_labels: z.array(
    z.object({
      id: z.string(),
      label: z.string(),
      x: z.number(),
      y: z.number(),
    }),
  ),
});

const manifestCache = new Map<string, unknown>();
const teamCache = new Map<string, TeamBriefData>();
const mapCache = new Map<string, CadMapData>();

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { credentials: 'omit' });
  if (!res.ok) {
    throw new Error(`Failed to fetch ${url} (HTTP ${res.status})`);
  }
  return (await res.json()) as T;
}

export async function loadManifest(): Promise<ManifestData> {
  const hit = manifestCache.get('manifest') as ManifestData | undefined;
  if (hit) return hit;
  const data = await fetchJson<ManifestData>('/data/manifest.json');
  manifestCache.set('manifest', data);
  return data;
}

export async function loadLeaguePrecedent(): Promise<LeaguePrecedentData> {
  const hit = manifestCache.get('precedent') as LeaguePrecedentData | undefined;
  if (hit) return hit;
  const data = await fetchJson<LeaguePrecedentData>('/data/league_precedent.json');
  manifestCache.set('precedent', data);
  return data;
}

export async function loadAuditMetrics(): Promise<AuditMetricsData> {
  const hit = manifestCache.get('audit') as AuditMetricsData | undefined;
  if (hit) return hit;
  const data = await fetchJson<AuditMetricsData>('/data/audit_metrics.json');
  manifestCache.set('audit', data);
  return data;
}

export async function loadTeamBrief(teamId: string): Promise<TeamBriefData> {
  const safeId = teamId.replace(/[^a-zA-Z0-9_-]/g, '');
  const hit = teamCache.get(safeId);
  if (hit) return hit;
  const data = await fetchJson<TeamBriefData>(`/data/teams/${safeId}.json`);
  teamCache.set(safeId, data);
  return data;
}

export async function loadCadMap(mapName: string): Promise<CadMapData> {
  const safeMap = mapName.toLowerCase().replace(/[^a-z0-9_-]/g, '');
  const hit = mapCache.get(safeMap);
  if (hit) return hit;
  const raw = await fetchJson<unknown>(`/data/maps/${safeMap}.json`);
  const parsed = cadMapSchema.parse(raw) as CadMapData;
  mapCache.set(safeMap, parsed);
  return parsed;
}
