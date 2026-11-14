/**
 * Conteúdo inicial (seed). Deriva dos dados estáticos existentes para que
 * o site arranque exatamente como está hoje, e o CMS passe a controlá-lo.
 */
import heroDesktopImg from "@/assets/hero-desktop.webp";
import heroMobileImg from "@/assets/hero-mobile.webp";
import { projects as seedProjects } from "@/data/projects";
import { site as seedSite } from "@/data/site";
import type { Content, CmsProject, SiteContent } from "./types";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const clone = (v: unknown): any => JSON.parse(JSON.stringify(v));

const site: SiteContent = {
  name: seedSite.name,
  role: seedSite.role,
  roleLong: seedSite.roleLong,
  nationality: seedSite.nationality,
  origin: seedSite.origin,
  base: seedSite.base,
  route: seedSite.route,
  coordinates: seedSite.coordinates,
  email: seedSite.email,
  whatsapp: "+351000000000",
  whatsappMsg: "Olá Chelton! Vi o teu portfólio e gostaria de falar sobre um projeto.",
  telegramToken: "",
  telegramChatId: "",
  widgetEnabled: true,
  craftWatermark: "CRAFT",
  giantFooterText: "CHELTON MAHOZE",
  availability: seedSite.availability,
  availabilityOpen: true,
  logo: "",
  photo: heroDesktopImg,
  favicon: "",
  copyright: `© 2026 ${seedSite.name}`,
  status: "online",

  nav: seedSite.nav.map((n) => ({
    id: n.id,
    label: n.label,
    target: n.id,
    visible: true,
  })),

  socials: seedSite.socials.map((s) => ({
    id: s.label.toLowerCase(),
    label: s.label,
    href: s.href,
    handle: s.handle,
    visible: true,
  })),

  hero: {
    greeting: seedSite.hero.greeting,
    headline: [...seedSite.hero.headline],
    sub: seedSite.hero.sub,
    meta: seedSite.hero.meta,
    scrollLabel: seedSite.hero.scrollLabel,
    image: heroDesktopImg,
    imageMobile: heroMobileImg,
    video: "",
    videoMobile: "",
    videoMuted: true,
  },

  intro: { ...seedSite.intro },

  stats: [
    { value: "04", label: "Projetos" },
    { value: "03", label: "Anos" },
    { value: "02", label: "Países" },
  ],

  about: {
    headline: [...seedSite.about.headline],
    statement: seedSite.about.statement,
    note: seedSite.about.note,
    bio: seedSite.about.statement,
  },

  principles: clone(seedSite.principles),
  skills: {
    practice: [...seedSite.skills.practice],
    tools: [...seedSite.skills.tools],
    headline: "Design, produto e desenvolvimento.",
    description:
      "Crio websites, interfaces e sistemas digitais que tornam ideias mais fáceis de compreender, utilizar e implementar.",
  },
  process: {
    ...clone(seedSite.process),
    footerNote: "Do primeiro rabisco ao último pixel — sem atalhos.",
  },
  marquee: {
    craft: [...seedSite.marquee.craft],
    cta: [...seedSite.marquee.cta],
  },
  contact: {
    headline: [...seedSite.contact.headline],
    text: seedSite.contact.text,
    cta: seedSite.contact.cta,
    watermark: "VAMOS",
  },
  ui: clone(seedSite.ui),
};

const projects: CmsProject[] = seedProjects.map((p, i) => ({
  id: p.slug,
  slug: p.slug,
  index: p.index,
  title: p.title,
  category: p.category,
  client: "Projeto pessoal",
  year: p.year,
  url: p.url,
  repo: "",
  summary: p.summary,
  description: p.study.overview.join("\n\n"),
  layout: p.layout,
  objectPosition: p.objectPosition ?? "center 35%",
  tone: p.tone,
  featured: i < 3,
  order: i,
  status: "published",
  palette: clone(p.palette),
  tech: [...p.meta.stack],
  services: p.meta.role.split(" · "),
  tags: p.category.split(" / ").map((t) => t.trim()),
  cover: { ...p.cover },
  gallery: p.gallery.map((g) => ({ ...g })),
  meta: { ...p.meta, stack: [...p.meta.stack] },
  study: clone(p.study),
  blocks: [],
}));

export const defaultContent: Content = {
  version: 1,
  site,
  projects,
  services: [
    {
      id: "uiux",
      name: "UI / UX Design",
      description:
        "Interfaces e experiências pensadas a partir do comportamento real das pessoas — da arquitetura ao último detalhe.",
      icon: "Layers",
      price: "desde 900 €",
      order: 0,
      visible: true,
    },
    {
      id: "web",
      name: "Web Design",
      description:
        "Sites editoriais e páginas de produto com direção de arte própria, tipografia forte e ritmo cinematográfico.",
      icon: "Monitor",
      price: "desde 1.200 €",
      order: 1,
      visible: true,
    },
    {
      id: "dev",
      name: "Creative Development",
      description:
        "Implementação em React/Next com motion design baseado em física — do Figma ao código, sem perder intenção.",
      icon: "Code",
      price: "desde 1.500 €",
      order: 2,
      visible: true,
    },
    {
      id: "systems",
      name: "Design Systems",
      description:
        "Bibliotecas de componentes, tokens e documentação para equipas manterem consistência à escala.",
      icon: "Grid",
      price: "sob consulta",
      order: 3,
      visible: true,
    },
  ],
  pricing: [
    {
      id: "starter",
      name: "Landing page",
      badge: "Presença digital",
      popular: false,
      scope: "Orçamento personalizado",
      desc: "Uma página estratégica para apresentar a tua marca, serviço ou produto e transformar visitas em contactos.",
      features: [
        "Estrutura orientada para conversão",
        "Design responsivo para mobile e desktop",
        "Integração de contacto e redes sociais",
        "SEO técnico essencial",
      ],
      cta: "Pedir orçamento",
      accentColor: "from-blue-500/20 to-indigo-500/0",
      order: 0,
      visible: true,
    },
    {
      id: "pro",
      name: "Website completo",
      badge: "Mais procurado",
      popular: true,
      scope: "Orçamento personalizado",
      desc: "Um website completo para comunicar a tua proposta de valor, explicar os serviços e criar confiança.",
      features: [
        "Arquitetura de informação e UX",
        "UI personalizada e sistema visual",
        "Animações e interações com propósito",
        "Formulário e integrações essenciais",
        "Acompanhamento até ao lançamento",
      ],
      cta: "Pedir orçamento",
      accentColor: "from-emerald-500/25 to-teal-500/0",
      order: 1,
      visible: true,
    },
    {
      id: "full",
      name: "Produto digital",
      badge: "Experiência completa",
      popular: false,
      scope: "Orçamento personalizado",
      desc: "Da ideia ao protótipo e à implementação: uma experiência digital preparada para crescer com o produto.",
      features: [
        "Pesquisa, fluxos e prototipagem",
        "UI/UX de alta fidelidade",
        "Design system e componentes",
        "Desenvolvimento front-end quando necessário",
        "Documentação e apoio à implementação",
      ],
      cta: "Falar sobre o projeto",
      accentColor: "from-amber-500/20 to-orange-500/0",
      order: 2,
      visible: true,
    },
  ],
  experience: [
    {
      id: "e1",
      year: "2026",
      role: "Founder / Designer",
      company: "ORBITA",
      description: "Estúdio digital independente focado em experiências web premium.",
      current: true,
    },
    {
      id: "e2",
      year: "2025",
      role: "UI/UX Designer",
      company: "Freelance",
      description: "Projetos de produto digital, e-commerce e identidade para clientes e marcas próprias.",
      current: false,
    },
  ],
  education: [
    { id: "ed1", year: "2024", title: "Design Digital", place: "Portugal" },
  ],
  seo: [
    {
      path: "/",
      title: "Chelton Mahoze — Designer UI/UX",
      description:
        "Designer UI/UX e digital moçambicano, em Portugal. Desenho experiências digitais com curiosidade, intenção e movimento.",
      keywords: "UI/UX, designer, Moçambique, Portugal, web design, motion",
      ogImage: "",
    },
  ],
  design: {
    bg: "#F5F5F2",
    fg: "#111111",
    muted: "#666666",
    accent: "#1F3BFF",
    radius: 6,
    fontHeading: "Geist",
    fontBody: "Geist",
    fontSizeHeroGreeting: 1.0,
    fontSizeHeroHeadline: 1.0,
    fontSizeHeroSub: 1.0,
    fontSizeHeroMeta: 1.0,
    fontSizeHeroScroll: 1.0,
    fontSizeGlobal: 1.0,
    animations: true,
    pageTransitions: true,
    cursorEffects: true,
    grain: true,
  },
  testimonials: [
    {
      id: "t1",
      author: "Sofia Carvalho",
      role: "Head of Product",
      company: "TechStudio",
      avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80",
      quote: "O Chelton transformou completamente a experiência do nosso produto. A sua visão de UI/UX aliada ao cuidado com animações criou um resultado excecional!",
      rating: 5,
      order: 1,
      visible: true,
    },
    {
      id: "t2",
      author: "Diogo Mendes",
      role: "Fundador & CEO",
      company: "Nexa Digital",
      avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80",
      quote: "Profissionalismo impecável, entrega no prazo e um gosto estético incrível. Trabalhar com o Chelton é garantia de um produto com acabamento de topo.",
      rating: 5,
      order: 2,
      visible: true,
    },
  ],
  media: [],
  leads: [],
  events: [],
  auth: { passwordHash: "", updatedAt: 0 },
  activity: [],
};
