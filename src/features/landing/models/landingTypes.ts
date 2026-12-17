/** Shapes the background morphs between (see morphShapes.ts). */
export type MorphShapeName = 'blob' | 'circle' | 'box' | 'house' | 'door';

/** Palette colours a section or card can own. */
export type Tone = 'ember' | 'mango' | 'pandan' | 'lagoon' | 'navy' | 'gold';

export interface NavLink {
  label: string;
  to: string;
}

export interface CallToAction {
  label: string;
  to: string;
}

export interface HeroContent {
  lineOne: string;
  lineTwoLead: string;
  lineTwoAccent: string;
  body: string;
  primary: CallToAction;
  secondary: CallToAction;
}

export interface SaleLine {
  name: string;
  qty: number;
  price: number;
}

export interface SampleSale {
  branch: string;
  lines: SaleLine[];
  payLabel: string;
}

/** One beat of the "messy counter → tidy house" story. */
export interface CounterStep {
  id: 'stock' | 'sales' | 'branches';
  messyLabel: string;
  problem: string;
  detail: string;
  fix: string;
}

export type RoomShape = 'pill' | 'box' | 'roof' | 'arch';

export interface Room {
  id: 'counter' | 'stockroom' | 'office' | 'frontdoor';
  name: string;
  product: string;
  title: string;
  body: string;
  points: string[];
  tone: Tone;
  shape: RoomShape;
}

export interface IslandPoint {
  id: string;
  label: string;
  x: number;
  y: number;
  isHome?: boolean;
}

export interface IslandsContent {
  title: string;
  body: string;
  facts: { title: string; body: string }[];
  dots: [number, number][];
  branches: IslandPoint[];
}

export interface OfflineContent {
  title: string;
  body: string;
}

export interface DoorContent {
  lead: string;
  title: string;
  body: string;
  cta: CallToAction;
}

export interface HomeContent {
  hero: HeroContent;
  sale: SampleSale;
  counter: { title: string; steps: CounterStep[] };
  rooms: { title: string; body: string; items: Room[] };
  islands: IslandsContent;
  offline: OfflineContent;
  door: DoorContent;
}

export interface Value {
  shape: Extract<MorphShapeName, 'box' | 'house' | 'door'>;
  part: string;
  name: string;
  body: string;
  tone: Tone;
}

/** Story milestones stay blank (null) until the owner supplies real ones. */
export interface Milestone {
  when: string | null;
  title: string | null;
  body: string | null;
}

export interface AboutContent {
  verse: { text: string; reference: string };
  meaning: { title: string; body: string };
  story: { title: string; body: string; milestones: Milestone[] };
  values: { title: string; items: Value[] };
  maker: { title: string; body: string };
  cta: CallToAction & { title: string };
}

export interface Service {
  id: string;
  name: string;
  summary: string;
  points: string[];
  facts: string[];
  tone: Tone;
}

export interface SetupStep {
  title: string;
  body: string;
}

export interface Faq {
  q: string;
  a: string;
}

export interface ServicesContent {
  intro: { title: string; body: string };
  items: Service[];
  setup: { title: string; steps: SetupStep[] };
  pricing: { title: string; body: string; sizes: string[]; cta: CallToAction };
  faq: { title: string; items: Faq[] };
}

export interface ContactDetail {
  label: string;
  /** null = not supplied yet; shown as a marked blank. */
  value: string | null;
}

export interface ContactContent {
  title: string;
  body: string;
  details: ContactDetail[];
  quick: { title: string; items: Faq[] };
  branchOptions: string[];
}

export interface SiteContent {
  links: NavLink[];
  demo: CallToAction;
  tagline: string;
  footerNote: string;
}
