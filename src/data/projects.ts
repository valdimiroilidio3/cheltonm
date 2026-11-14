/**
 * Dados centralizados dos projetos. A secção de trabalho e as páginas de
 * case study são geradas a partir desta lista. As imagens são capturas de
 * ecrã reais dos sites publicados.
 */
import { shots } from "@/assets/work";

export type ProjectImage = {
  src: string;
  alt: string;
  w: number;
  h: number;
};

export type ProjectLayout = "full" | "right" | "left" | "center";

export interface Project {
  slug: keyof typeof shots;
  index: string;
  title: string;
  category: string;
  year: string;
  url: string;
  summary: string;
  layout: ProjectLayout;
  objectPosition?: string;
  tone: "dark" | "light";
  palette: { name: string; hex: string }[];
  fragment: { kicker: string; title: string; action: string };
  cover: ProjectImage;
  gallery: ProjectImage[];
  meta: { role: string; type: string; stack: string[] };
  study: {
    overview: string[];
    problem: string[];
    approach: string[];
    design: string[];
    interaction: string[];
    result: string[];
  };
}

const COVER = { w: 1600, h: 900 };
const SHOT = { w: 1440, h: 900 };

export const projects: Project[] = [
  {
    slug: "orbita",
    index: "01",
    title: "ORBITA",
    category: "Estúdio Digital / UI/UX",
    year: "2026",
    url: "https://v0-orbita-site.vercel.app/",
    summary:
      "Website para um estúdio digital, com foco em posicionamento, apresentação de serviços e geração de contactos.",
    layout: "full",
    objectPosition: "center 30%",
    tone: "dark",
    palette: [
      { name: "Preto", hex: "#0E0E0E" },
      { name: "Lima", hex: "#C6F24E" },
      { name: "Papel", hex: "#F5F5F2" },
    ],
    fragment: {
      kicker: "Estúdio",
      title: "Sites que trabalham pelo seu negócio.",
      action: "Iniciar um projeto",
    },
    cover: { src: shots.orbita.cover, alt: "Página inicial do site ORBITA — landing page escura com tipografia gigante.", ...COVER },
    gallery: [
      { src: shots.orbita.shots[0], alt: "Página inicial do site ORBITA — hero escuro com tipografia de grande escala.", ...SHOT },
      { src: shots.orbita.shots[1], alt: "Secção de projetos do site ORBITA, com lista editorial de trabalhos.", ...SHOT },
      { src: shots.orbita.shots[2], alt: "Tabela de preços do site ORBITA — planos e valores.", ...SHOT },
    ],
    meta: {
      role: "Design & Desenvolvimento",
      type: "Conceito · Projeto pessoal",
      stack: ["Figma", "Next.js", "Tailwind CSS", "Framer Motion"],
    },
    study: {
      overview: [
        "A ORBITA é um conceito próprio para um estúdio digital independente — o tipo de estúdio que eu gostaria de construir: pequeno, deliberado e obcecado com o detalhe.",
        "O site tinha de comunicar um ponto de vista, não uma lista de serviços. Cada secção foi tratada como uma afirmação.",
      ],
      problem: [
        "A maioria dos sites de estúdios parece igual: as mesmas grelhas, as mesmas promessas, a mesma hero. O desafio era fazer com que um estúdio parecesse um objeto editorial com uma voz clara, sem deixar de ser, obviamente, um negócio que se pode contratar.",
      ],
      approach: [
        "Comecei pela tipografia e pelo ritmo antes de tocar em qualquer imagem. Títulos enormes, muito espaço em branco e um ritmo lento e cinematográfico das secções definiram o tom.",
        "O conteúdo foi reduzido ao essencial: aquilo em que o estúdio acredita, o que faz e como iniciar uma conversa.",
      ],
      design: [
        "Paleta quase monocromática com um acento em lima, usado apenas onde é preciso atenção.",
        "Uma grotesk contemporânea em tamanhos extremos — tracking apertado no display, mais aberto nas etiquetas.",
        "Visuais de largura total a alternar com colunas de texto estreitas para criar respiração.",
      ],
      interaction: [
        "Revelações guiadas pelo scroll com springs curtas e físicas.",
        "Botões magnéticos e estados de hover que respondem ao cursor.",
        "Navegação que se mantém minimal e translúcida, sem competir com o conteúdo.",
      ],
      result: [
        "O resultado é um site de estúdio que se lê como um manifesto — silencioso, confiante e claramente art-directed. Tornou-se a base para a forma como abordo cada projeto seguinte.",
      ],
    },
  },
  {
    slug: "sidmissabeauty",
    index: "02",
    title: "SIDMISSA BEAUTY",
    category: "Beleza / E-commerce / UI/UX",
    year: "2025",
    url: "https://sidmissa-beauty.vercel.app/",
    summary:
      "Experiência de e-commerce de beleza criada para apresentar produtos com clareza e tornar a compra mais simples e envolvente.",
    layout: "right",
    objectPosition: "center 35%",
    tone: "light",
    palette: [
      { name: "Linho", hex: "#EFE7DE" },
      { name: "Argila", hex: "#C9A78E" },
      { name: "Cacau", hex: "#3A2A22" },
    ],
    fragment: {
      kicker: "Skincare · 30 ml",
      title: "Sérum hidratante com vitamina C.",
      action: "Adicionar ao cesto",
    },
    cover: { src: shots.sidmissabeauty.cover, alt: "Página inicial do site SIDMISSA BEAUTY.", ...COVER },
    gallery: [
      { src: shots.sidmissabeauty.shots[0], alt: "Página inicial do site SIDMISSA BEAUTY — hero com fotografia e tipografia serifada.", ...SHOT },
      { src: shots.sidmissabeauty.shots[1], alt: "Galeria de trabalhos do site SIDMISSA BEAUTY, com filtros por serviço.", ...SHOT },
      { src: shots.sidmissabeauty.shots[2], alt: "Secção de informações e marcação do site SIDMISSA BEAUTY.", ...SHOT },
    ],
    meta: {
      role: "UI/UX Design · Front-end",
      type: "Conceito · Projeto pessoal",
      stack: ["Figma", "Next.js", "Tailwind CSS", "Framer Motion"],
    },
    study: {
      overview: [
        "A Sidmissa Beauty é uma experiência exploratória de e-commerce para uma marca de beleza. O objetivo era fazer com que comprar parecesse folhear uma prateleira bem iluminada: calmo, tátil e sem pressa.",
      ],
      problem: [
        "O e-commerce de beleza costuma ser barulhento — banners, descontos, contagens decrescentes. Quis explorar o oposto: uma interface que dá um passo atrás e deixa a textura, a luz e a fotografia de produto convencerem.",
      ],
      approach: [
        "Construí a experiência em torno de alguns momentos: descobrir um produto, compreendê-lo e adicioná-lo ao cesto. Cada momento foi desenhado para parecer suave e deliberado.",
        "Neutros quentes, imagens de produto generosas e uma escrita curta e sensorial substituíram a habitual camada promocional.",
      ],
      design: [
        "Uma paleta quente e de baixo contraste, ancorada em off-white e tons de pele.",
        "Crops de produto grandes e editoriais com muito espaço negativo.",
        "Cartões de produto que se comportam como objetos: elevam-se subtilmente, revelam detalhe e voltam a assentar.",
      ],
      interaction: [
        "Revelações em hover com springs suaves nos cartões de produto.",
        "Um cesto discreto e permanente que só se expande quando é preciso.",
        "Transições de imagem que mantêm a continuidade espacial entre listagem e página de produto.",
      ],
      result: [
        "Uma exploração de e-commerce mais próxima de um lookbook do que de uma loja — e a prova de que a contenção também pode ser comercial.",
      ],
    },
  },
  {
    slug: "lumera",
    index: "03",
    title: "LUMERA",
    category: "Energia Renovável / Experiência Digital",
    year: "2025",
    url: "https://v0-lumera-solar.vercel.app/",
    summary:
      "Website para uma marca de energia solar, desenvolvido para explicar um serviço técnico de forma simples e orientar o utilizador até ao pedido de simulação.",
    layout: "left",
    objectPosition: "center 30%",
    tone: "light",
    palette: [
      { name: "Noite", hex: "#14213D" },
      { name: "Sol", hex: "#F2B84B" },
      { name: "Bruma", hex: "#F4F1EA" },
    ],
    fragment: {
      kicker: "Solar residencial",
      title: "Alimente a sua casa com a luz que já tem.",
      action: "Simular poupança",
    },
    cover: { src: shots.lumera.cover, alt: "Página inicial do site LUMERA — energia solar em Portugal.", ...COVER },
    gallery: [
      { src: shots.lumera.shots[0], alt: "Página inicial do site LUMERA — hero solar com tipografia de grande escala.", ...SHOT },
      { src: shots.lumera.shots[1], alt: "Portfólio de projetos solares do site LUMERA, com imagens reais.", ...SHOT },
      { src: shots.lumera.shots[2], alt: "Secção de engenharia e diferenciais do site LUMERA.", ...SHOT },
    ],
    meta: {
      role: "UI/UX Design · Front-end",
      type: "Conceito · Projeto pessoal",
      stack: ["Figma", "Next.js", "Tailwind CSS", "Framer Motion"],
    },
    study: {
      overview: [
        "A Lumera é um conceito para uma empresa de energia solar. O briefing que impus a mim próprio: fazer com que a energia renovável parecesse premium e humana, e não técnica e fria.",
      ],
      problem: [
        "Os sites de energia tendem a esconder a experiência sob jargão e imagens de stock. O desafio era explicar um produto técnico com clareza, mantendo uma atmosfera quente e otimista.",
      ],
      approach: [
        "Usei a luz como metáfora central — na fotografia, no ritmo das secções e na forma como o conteúdo se revela à medida que se faz scroll.",
        "A informação foi estruturada numa progressão clara: porquê solar, como funciona, o que é preciso para começar.",
      ],
      design: [
        "Uma paleta de azul profundo e luz solar quente, com muito espaço neutro entre ambos.",
        "Fotografia grande e cinematográfica de painéis e céu, com crops apertados.",
        "Hierarquia tipográfica que torna a informação complexa fácil de percorrer.",
      ],
      interaction: [
        "Revelações progressivas que seguem a ordem de leitura.",
        "Um fluxo de simulação simples e guiado, com feedback imediato.",
        "Parallax subtil na imagem para acrescentar profundidade sem distrair.",
      ],
      result: [
        "Uma experiência digital calma e credível para uma categoria que raramente recebe este nível de atenção ao detalhe.",
      ],
    },
  },
  {
    slug: "walk",
    index: "04",
    title: "WALK",
    category: "Fintech / Produto / UI/UX",
    year: "2025",
    url: "https://walkfashion.runable.site/",
    summary:
      "Conceito de produto financeiro para pagamentos internacionais, com uma interface focada em clareza, confiança e facilidade de utilização.",
    layout: "center",
    objectPosition: "center 35%",
    tone: "light",
    palette: [
      { name: "Carvão", hex: "#111111" },
      { name: "Névoa", hex: "#E8E8E6" },
      { name: "Osso", hex: "#F5F5F2" },
    ],
    fragment: {
      kicker: "Cartão WALK",
      title: "Dinheiro sem fronteiras.",
      action: "Personalizar cartão",
    },
    cover: { src: shots.walk.cover, alt: "Página inicial do site WALK — dinheiro sem fronteiras.", ...COVER },
    gallery: [
      { src: shots.walk.shots[0], alt: "Página inicial do site W4LK — hero noturno com campanha de futebol.", ...SHOT },
      { src: shots.walk.shots[1], alt: "Secção da coleção retrô do site W4LK.", ...SHOT },
      { src: shots.walk.shots[2], alt: "Secção da campanha match day do site W4LK.", ...SHOT },
    ],
    meta: {
      role: "UI/UX Design · Art Direction",
      type: "Conceito · Projeto pessoal",
      stack: ["Figma", "React", "Tailwind CSS", "GSAP"],
    },
    study: {
      overview: [
        "A Walk é um conceito de produto financeiro para mover, guardar e gastar dinheiro entre moedas. A ideia era simples: deixar o produto e a renderização do cartão liderarem, e desenhar uma interface que sabe quando desaparecer.",
      ],
      problem: [
        "As fintech costumam sobre-desenhar a moldura e sub-desenhar o ritmo. Quis uma experiência que parecesse folhear um editorial — com a utilidade de um produto real.",
      ],
      approach: [
        "Desenhei a experiência em torno do movimento: o cartão a girar, transições que transportam momentum de um ecrã para o outro.",
        "A interface usa um sistema tipográfico rigoroso e superfícies quase brancas para que o produto tenha sempre o contraste mais alto.",
      ],
      design: [
        "Contraste alto com crops editoriais e layouts assimétricos.",
        "Nome do produto sobredimensionado, usado como elemento gráfico.",
        "Moldura minimal: linhas finas, etiquetas pequenas, sem caixas.",
      ],
      interaction: [
        "Scroll contínuo com sequências de imagem que respondem à velocidade.",
        "Estados de hover que deslocam o crop de uma imagem em vez de a ampliarem.",
        "Painéis que entram com física de spring e podem ser interrompidos a meio do movimento.",
      ],
      result: [
        "Um produto financeiro que parece uma revista em movimento — e um campo de testes para muitas das ideias de interação que uso hoje em todo o lado.",
      ],
    },
  },
];

export const getProject = (slug?: string) =>
  projects.find((p) => p.slug === slug);

export const getNextProject = (slug: string) => {
  const i = projects.findIndex((p) => p.slug === slug);
  return projects[(i + 1) % projects.length];
};
