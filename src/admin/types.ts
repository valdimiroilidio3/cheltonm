/**
 * Tipos do CMS. O `Content` é a única fonte de verdade do site:
 * o painel escreve, o site público lê.
 */

export type Status = "published" | "draft" | "archived";

export type LeadStage = "new" | "contacted" | "negotiating" | "won" | "archived";

/* ------------------------------------------------------------------ */
/* Blocos de case study                                                 */
/* ------------------------------------------------------------------ */
export type BlockType =
  | "heading"
  | "text"
  | "quote"
  | "image"
  | "gallery"
  | "video"
  | "metrics"
  | "compare"
  | "cta"
  | "spacer";

export interface Block {
  id: string;
  type: BlockType;
  /** heading / quote / cta label */
  title?: string;
  /** text body, quote author, cta url */
  text?: string;
  meta?: string;
  /** image / video src */
  src?: string;
  alt?: string;
  /** gallery */
  items?: { src: string; alt?: string }[];
  /** metrics */
  metrics?: { value: string; label: string }[];
  /** compare */
  before?: string;
  after?: string;
  /** layout hint */
  wide?: boolean;
}

/* ------------------------------------------------------------------ */
/* Projeto                                                              */
/* ------------------------------------------------------------------ */
export interface CmsImage {
  src: string;
  alt: string;
  w: number;
  h: number;
}

export type ProjectLayout = "full" | "right" | "left" | "center";

export interface CmsProject {
  id: string;
  slug: string;
  index: string;
  title: string;
  category: string;
  client: string;
  year: string;
  url: string;
  repo: string;
  summary: string;
  description: string;
  layout: ProjectLayout;
  objectPosition: string;
  tone: "dark" | "light";
  featured: boolean;
  order: number;
  status: Status;
  palette: { name: string; hex: string }[];
  tech: string[];
  services: string[];
  tags: string[];
  cover: CmsImage;
  gallery: CmsImage[];
  meta: { role: string; type: string; stack: string[] };
  study: {
    overview: string[];
    problem: string[];
    approach: string[];
    design: string[];
    interaction: string[];
    result: string[];
  };
  /** Case study por blocos — se tiver blocos, substitui o `study` acima */
  blocks: Block[];
}

/* ------------------------------------------------------------------ */
/* Pricing                                                              */
/* ------------------------------------------------------------------ */
export interface PricingPackage {
  id: string;
  name: string;
  badge: string;
  popular: boolean;
  scope: string;
  desc: string;
  features: string[];
  cta: string;
  accentColor: string;
  order: number;
  visible: boolean;
}

/* ------------------------------------------------------------------ */
/* Serviços, experiência, educação                                      */
/* ------------------------------------------------------------------ */
export interface Service {
  id: string;
  name: string;
  description: string;
  icon: string;
  price: string;
  order: number;
  visible: boolean;
}

export interface ExperienceItem {
  id: string;
  year: string;
  role: string;
  company: string;
  description: string;
  current: boolean;
}

export interface EducationItem {
  id: string;
  year: string;
  title: string;
  place: string;
}

/* ------------------------------------------------------------------ */
/* Leads / mensagens                                                    */
/* ------------------------------------------------------------------ */
export interface Lead {
  id: string;
  createdAt: number;
  name: string;
  email: string;
  phone: string;
  company: string;
  projectType: string;
  budget: string;
  timeline: string;
  message: string;
  stage: LeadStage;
  read: boolean;
  notes: { id: string; at: number; text: string }[];
  source: string;
}

/* ------------------------------------------------------------------ */
/* Media                                                                */
/* ------------------------------------------------------------------ */
export interface MediaItem {
  id: string;
  name: string;
  type: string;
  size: number;
  w: number;
  h: number;
  createdAt: number;
  /** data URL (imagens optimizadas) guardado em IndexedDB */
  key: string;
}

/* ------------------------------------------------------------------ */
/* Analytics                                                            */
/* ------------------------------------------------------------------ */
export type EventName =
  | "pageview"
  | "cta_click"
  | "project_view"
  | "lead_created"
  | "link_click";

export interface AnalyticsEvent {
  id: string;
  at: number;
  name: EventName;
  path: string;
  label?: string;
  device: "desktop" | "mobile";
  region: string;
  referrer: string;
}

export type TrafficStatus = "idle" | "loading" | "ready" | "unavailable" | "no-key";

export interface TrafficBreakdown {
  label: string;
  value: number;
}

export interface TrafficDay {
  date: string;
  pageviews: number;
  sessions: number;
}

/** Relatório agregado devolvido por GET /api/analytics (dados reais). */
export interface TrafficReport {
  source: "database";
  days: number;
  since: string;
  generatedAt: number;
  totals: {
    pageviews: number;
    sessions: number;
    leads: number;
    ctaClicks: number;
    projectViews: number;
    conversion: number;
  };
  daily: TrafficDay[];
  topPages: TrafficBreakdown[];
  topProjects: TrafficBreakdown[];
  devices: TrafficBreakdown[];
  sources: TrafficBreakdown[];
  countries: TrafficBreakdown[];
  vitals: { lcp: number | null; cls: number | null; inp: number | null; fcp: number | null };
}

/* ------------------------------------------------------------------ */
/* Conteúdo do site                                                     */
/* ------------------------------------------------------------------ */
export interface NavItem {
  id: string;
  label: string;
  target: string;
  visible: boolean;
}

export interface SocialItem {
  id: string;
  label: string;
  href: string;
  handle: string;
  visible: boolean;
}

export interface SeoPage {
  path: string;
  title: string;
  description: string;
  keywords: string;
  ogImage: string;
}

export interface DesignTokens {
  bg: string;
  fg: string;
  muted: string;
  accent: string;
  radius: number;
  fontHeading: string;
  fontBody: string;
  workLayoutMode?: string;
  /* Fontes específicas */
  fontCraftFamily?: string;
  fontGiantFooterFamily?: string;
  /* Fonte personalizada por upload */
  customFontName?: string;
  customFontDataUrl?: string;
  /* Animações de Texto */
  craftAnimation?: "none" | "pulse" | "float" | "glow" | "marquee";
  footerGiantAnimation?: "none" | "pulse" | "float" | "glow";
  heroHeadlineAnimation?: "none" | "pulse" | "glow";
  /* Tamanhos detalhados da Hero */
  fontSizeHeroGreeting?: number;
  fontSizeHeroHeadline?: number;
  fontSizeHeroSub?: number;
  fontSizeHeroMeta?: number;
  fontSizeHeroScroll?: number;
  /* Tamanhos adicionais de textos grandes */
  fontSizeCraft?: number;
  fontSizeGiantFooter?: number;
  /* Tamanho global do site */
  fontSizeGlobal?: number;
  animations: boolean;
  pageTransitions: boolean;
  cursorEffects: boolean;
  grain: boolean;
}

export interface Testimonial {
  id: string;
  author: string;
  role: string;
  company: string;
  avatar: string;
  quote: string;
  rating: number;
  order: number;
  visible: boolean;
}

export interface SiteContent {
  name: string;
  role: string;
  roleLong: string;
  nationality: string;
  origin: string;
  base: string;
  route: string;
  coordinates: string;
  email: string;
  whatsapp: string;
  whatsappMsg?: string;
  widgetEnabled?: boolean;
  availability: string;
  availabilityOpen: boolean;
  logo: string;
  photo: string;
  favicon: string;
  copyright: string;
  status: "online" | "maintenance";
  cvUrl?: string;
  cvFileName?: string;
  craftWatermark?: string;
  giantFooterText?: string;

  nav: NavItem[];
  socials: SocialItem[];

  hero: {
    greeting: string;
    headline: string[];
    sub: string;
    meta: string;
    scrollLabel: string;
    image: string;
    imageMobile?: string;
    video?: string;
    videoMobile?: string;
    videoMuted?: boolean;
    grayscale?: boolean;
  };

  intro: { statement: string; workLabel: string; workTitle: string };

  stats: { value: string; label: string }[];

  about: { headline: string[]; statement: string; note: string; bio: string };

  principles: { index: string; title: string; text: string; detail: string }[];

  skills: {
    practice: string[];
    tools: string[];
    headline?: string;
    description?: string;
  };

  process: {
    label: string;
    title: string;
    footerNote?: string;
    steps: { index: string; title: string; text: string; tags: string[] }[];
  };

  marquee: { craft: string[]; cta: string[] };

  contact: { headline: string[]; text: string; cta: string; watermark?: string };

  ui: Record<string, string> & {
    studyLabels: Record<string, string>;
  };
}

export interface Content {
  version: number;
  site: SiteContent;
  projects: CmsProject[];
  services: Service[];
  pricing: PricingPackage[];
  testimonials: Testimonial[];
  experience: ExperienceItem[];
  education: EducationItem[];
  seo: SeoPage[];
  design: DesignTokens;
  media: MediaItem[];
  leads: Lead[];
  events: AnalyticsEvent[];
  auth: {
    passwordHash: string;
    updatedAt: number;
    salt?: string;
    iterations?: number;
    algorithm?: string;
  };
  activity: { id: string; at: number; text: string }[];
}
