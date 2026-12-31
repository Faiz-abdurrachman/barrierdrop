export type ValorantRole = 'Sentinel' | 'Initiator' | 'Controller' | 'Duelist';

export interface AbilityMeta {
  name: string;
  agent: string;
  role: ValorantRole;
}

const ABILITY_CATALOG: Record<string, AbilityMeta> = {
  aftershock: { name: 'Aftershock', agent: 'Breach', role: 'Initiator' },
  alarmbot: { name: 'Alarmbot', agent: 'Killjoy', role: 'Sentinel' },
  armageddon: { name: 'Armageddon', agent: 'Tejo', role: 'Initiator' },
  'blast-pack': { name: 'Blast Pack', agent: 'Raze', role: 'Duelist' },
  blaze: { name: 'Blaze', agent: 'Phoenix', role: 'Duelist' },
  blindside: { name: 'Blindside', agent: 'Yoru', role: 'Duelist' },
  'boom-bot': { name: 'Boom Bot', agent: 'Raze', role: 'Duelist' },
  cascade: { name: 'Cascade', agent: 'Harbor', role: 'Controller' },
  cove: { name: 'Cove', agent: 'Harbor', role: 'Controller' },
  curveball: { name: 'Curveball', agent: 'Phoenix', role: 'Duelist' },
  'dark-cover': { name: 'Dark Cover', agent: 'Omen', role: 'Controller' },
  dizzy: { name: 'Dizzy', agent: 'Gekko', role: 'Initiator' },
  'double-tap': { name: 'Double Tap', agent: 'Iso', role: 'Duelist' },
  fakeout: { name: 'Fakeout', agent: 'Yoru', role: 'Duelist' },
  'fault-line': { name: 'Fault Line', agent: 'Breach', role: 'Initiator' },
  'flash-drive': { name: 'FLASH/drive', agent: 'KAY/O', role: 'Initiator' },
  flashpoint: { name: 'Flashpoint', agent: 'Breach', role: 'Initiator' },
  'frag-ment': { name: 'FRAG/ment', agent: 'KAY/O', role: 'Initiator' },
  'from-the-shadows': { name: 'From the Shadows', agent: 'Omen', role: 'Controller' },
  gatecrash: { name: 'Gatecrash', agent: 'Yoru', role: 'Duelist' },
  gravnet: { name: 'GravNet', agent: 'Deadlock', role: 'Sentinel' },
  'gravity-well': { name: 'Gravity Well', agent: 'Astra', role: 'Controller' },
  'guided-salvo': { name: 'Guided Salvo', agent: 'Tejo', role: 'Initiator' },
  'guiding-light': { name: 'Guiding Light', agent: 'Skye', role: 'Initiator' },
  haunt: { name: 'Haunt', agent: 'Fade', role: 'Initiator' },
  headhunter: { name: 'Headhunter', agent: 'Chamber', role: 'Sentinel' },
  'high-gear': { name: 'High Gear', agent: 'Neon', role: 'Duelist' },
  'high-tide': { name: 'High Tide', agent: 'Harbor', role: 'Controller' },
  'hot-hands': { name: 'Hot Hands', agent: 'Phoenix', role: 'Duelist' },
  incendiary: { name: 'Incendiary', agent: 'Brimstone', role: 'Controller' },
  'light-speed': { name: 'Lightspeed', agent: 'Waylay', role: 'Duelist' },
  'mosh-pit': { name: 'Mosh Pit', agent: 'Gekko', role: 'Initiator' },
  nanoswarm: { name: 'Nanoswarm', agent: 'Killjoy', role: 'Sentinel' },
  'nebula-dissipate': { name: 'Nebula / Dissipate', agent: 'Astra', role: 'Controller' },
  'neural-theft': { name: 'Neural Theft', agent: 'Cypher', role: 'Sentinel' },
  'nova-pulse': { name: 'Nova Pulse', agent: 'Astra', role: 'Controller' },
  'orbital-strike': { name: 'Orbital Strike', agent: 'Brimstone', role: 'Controller' },
  'owl-drone': { name: 'Owl Drone', agent: 'Sova', role: 'Initiator' },
  'paint-shells': { name: 'Paint Shells', agent: 'Raze', role: 'Duelist' },
  paranoia: { name: 'Paranoia', agent: 'Omen', role: 'Controller' },
  'poison-cloud': { name: 'Poison Cloud', agent: 'Viper', role: 'Controller' },
  prowler: { name: 'Prowler', agent: 'Fade', role: 'Initiator' },
  razorvine: { name: 'Razorvine', agent: 'Vyse', role: 'Sentinel' },
  'recon-bolt': { name: 'Recon Bolt', agent: 'Sova', role: 'Initiator' },
  refract: { name: 'Refract', agent: 'Waylay', role: 'Duelist' },
  'relay-bolt': { name: 'Relay Bolt', agent: 'Neon', role: 'Duelist' },
  ruse: { name: 'Ruse', agent: 'Clove', role: 'Controller' },
  seize: { name: 'Seize', agent: 'Fade', role: 'Initiator' },
  'shock-bolt': { name: 'Shock Bolt', agent: 'Sova', role: 'Initiator' },
  'shrouded-step': { name: 'Shrouded Step', agent: 'Omen', role: 'Controller' },
  'sky-smoke': { name: 'Sky Smoke', agent: 'Brimstone', role: 'Controller' },
  'slow-orb': { name: 'Slow Orb', agent: 'Sage', role: 'Sentinel' },
  'snake-bite': { name: 'Snake Bite', agent: 'Viper', role: 'Controller' },
  'special-delivery': { name: 'Special Delivery', agent: 'Tejo', role: 'Initiator' },
  stars: { name: 'Astral Stars', agent: 'Astra', role: 'Controller' },
  'stealth-drone': { name: 'Stealth Drone', agent: 'Tejo', role: 'Initiator' },
  'stim-beacon': { name: 'Stim Beacon', agent: 'Brimstone', role: 'Controller' },
  tailwind: { name: 'Tailwind', agent: 'Jett', role: 'Duelist' },
  trailblazer: { name: 'Trailblazer', agent: 'Skye', role: 'Initiator' },
  trapwire: { name: 'Trapwire', agent: 'Cypher', role: 'Sentinel' },
  turret: { name: 'Turret', agent: 'Killjoy', role: 'Sentinel' },
  undercut: { name: 'Undercut', agent: 'Iso', role: 'Duelist' },
  'zero-point': { name: 'ZERO/point', agent: 'KAY/O', role: 'Initiator' },
};

const AGENT_NAMES: Record<string, string> = {
  astra: 'Astra',
  breach: 'Breach',
  brimstone: 'Brimstone',
  chamber: 'Chamber',
  clove: 'Clove',
  cypher: 'Cypher',
  deadlock: 'Deadlock',
  fade: 'Fade',
  gekko: 'Gekko',
  harbor: 'Harbor',
  iso: 'Iso',
  jett: 'Jett',
  'kay/o': 'KAY/O',
  kayo: 'KAY/O',
  killjoy: 'Killjoy',
  neon: 'Neon',
  omen: 'Omen',
  phoenix: 'Phoenix',
  raze: 'Raze',
  reyna: 'Reyna',
  sage: 'Sage',
  skye: 'Skye',
  sova: 'Sova',
  tejo: 'Tejo',
  veto: 'Veto',
  viper: 'Viper',
  vyse: 'Vyse',
  waylay: 'Waylay',
  yoru: 'Yoru',
};

export function formatAbility(slug: string): AbilityMeta {
  const key = slug.toLowerCase();
  const known = ABILITY_CATALOG[key];
  if (known) return known;
  const fallbackName = slug
    .split(/[-_]+/)
    .map((part) => (part ? part[0]!.toUpperCase() + part.slice(1) : ''))
    .join(' ');
  return { name: fallbackName, agent: 'Agent', role: 'Initiator' };
}

export function formatAgentName(slug: string): string {
  const key = slug.toLowerCase();
  return AGENT_NAMES[key] ?? (slug ? slug[0]!.toUpperCase() + slug.slice(1) : slug);
}

export function formatCredBand(band: string): { shortCred: string; tierLabel: string } {
  const credStr = band.replace(/\$/g, '') + '¤';
  if (band.startsWith('<')) return { shortCred: `<22k¤`, tierLabel: 'Eco' };
  if (band.includes('22k')) return { shortCred: '22k-28k¤', tierLabel: 'Force' };
  if (band.includes('28k')) return { shortCred: '28k-35k¤', tierLabel: 'Full Buy' };
  if (band.includes('35k')) return { shortCred: '35k+¤', tierLabel: 'Op Bank' };
  return { shortCred: credStr, tierLabel: 'Buy' };
}
