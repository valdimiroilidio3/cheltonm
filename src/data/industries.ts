export interface SpecificQuestion {
  question: string;
  options: string[];
}

export interface IndustryCategory {
  id: string;
  name: string;
  group: string;
  icon: string;
  suggestedFeatures: string[];
  keywords?: string[];
  specificQuestions?: SpecificQuestion[];
}

export const INDUSTRIES: IndustryCategory[] = [
  /* Alimentação, Restauração & Cafetarias */
  {
    id: "cafetaria",
    name: "Cafetaria, Coffe Shop & Bistro",
    group: "Alimentação & Restauração",
    icon: "Coffee",
    keywords: ["cofetaria", "café", "bistro", "pastéis", "brunch", "cafeteria"],
    suggestedFeatures: [
      "Menu Digital QR Code",
      "Reservas Online (WhatsApp)",
      "Retirada no Balcão & Delivery",
      "Localização & Horários de Funcionamento",
    ],
    specificQuestions: [
      {
        question: "Como funciona a modalidade de pedidos e entregas?",
        options: [
          "Entrega (Delivery) + Retirada no Balcão (Takeaway)",
          "Apenas Retirada no Balcão (Takeaway)",
          "Reservas de Mesa + Consumo no Local",
        ],
      },
      {
        question: "Pretende integrar Menu Digital QR Code?",
        options: [
          "Sim, Menu QR Code interativo no telemóvel",
          "Não, apenas ementa tradicional estática",
        ],
      },
    ],
  },
  {
    id: "padaria",
    name: "Padaria, Pastelaria & Confeitaria",
    group: "Alimentação & Restauração",
    icon: "Cake",
    keywords: ["pão", "bolo", "doce", "encomenda", "padaria", "confeitaria"],
    suggestedFeatures: [
      "Catálogo de Bolos & Encomendamento",
      "Pedidos Directos via WhatsApp",
      "Retirada no Estabelecimento (Takeaway)",
      "Galeria de Especialidades & Horários",
    ],
    specificQuestions: [
      {
        question: "Como são geridas as encomendas de bolos e doces?",
        options: [
          "Encomenda com antecedência via WhatsApp",
          "Retirada direta no estabelecimento",
          "Entrega ao domicílio de pastelaria",
        ],
      },
    ],
  },
  {
    id: "restaurante",
    name: "Restaurante & Fine Dining",
    group: "Alimentação & Restauração",
    icon: "Utensils",
    keywords: ["comida", "jantar", "almoço", "menu", "gourmet", "restaurante"],
    suggestedFeatures: [
      "Sistema de Reservas Directas (WhatsApp)",
      "Menu de Degustação Interativo",
      "Carta de Vinhos & Cocktails",
      "Localização & Horários",
    ],
    specificQuestions: [
      {
        question: "Como funciona a gestão de reservas?",
        options: [
          "Reservas de mesa instantâneas via WhatsApp",
          "Formulário de pedido de reserva com confirmação manual",
        ],
      },
    ],
  },
  {
    id: "hamburgueria",
    name: "Hamburgueria, Pizzeria & Fast Casual",
    group: "Alimentação & Restauração",
    icon: "Flame",
    keywords: ["hambúrguer", "pizza", "delivery", "takeaway", "fastfood"],
    suggestedFeatures: [
      "Pedidos Online para Delivery & Takeaway",
      "Menu de Ingredientes Personalizados",
      "Integração WhatsApp Order Automático",
    ],
    specificQuestions: [
      {
        question: "Quais as opções de atendimento no menu?",
        options: [
          "Delivery ao Domicílio + Retirada no Balcão",
          "Apenas Retirada no Balcão (Takeaway)",
        ],
      },
    ],
  },

  /* Beleza, Estética & Cuidados Pessoais */
  {
    id: "salao-beleza",
    name: "Salão de Beleza & Cabeleireiro",
    group: "Beleza, Estética & Bem-Estar",
    icon: "Scissors",
    keywords: ["cabelo", "penteado", "salao", "cabeleireiro", "manicure", "pedicure"],
    suggestedFeatures: [
      "Agendamento Online por Profissional",
      "Tabela de Serviços & Preços",
      "Portfólio Antes & Depois",
      "Lembretes de Marcação via WhatsApp",
    ],
    specificQuestions: [
      {
        question: "Como pretende disponibilizar as marcações?",
        options: [
          "Escolha de profissional, serviço e horário disponível",
          "Pedido de marcação rápida via WhatsApp",
        ],
      },
    ],
  },
  {
    id: "barbearia",
    name: "Barbearia & Grooming Masculino",
    group: "Beleza, Estética & Bem-Estar",
    icon: "Scissors",
    keywords: ["barba", "corte", "barbeiro", "men", "grooming"],
    suggestedFeatures: [
      "Agendamento Rápido no Telemóvel",
      "Catálogo de Cortes & Barba",
      "Clube de Membros & Pacotes Mensais",
    ],
    specificQuestions: [
      {
        question: "Deseja sistema de marcação de cortes online?",
        options: [
          "Sim, marcação de corte/barba no telemóvel",
          "Apenas contacto telefónico / WhatsApp",
        ],
      },
    ],
  },
  {
    id: "clinica-estetica",
    name: "Clínica de Estética, Spa & Dermatologia",
    group: "Beleza, Estética & Bem-Estar",
    icon: "Sparkles",
    keywords: ["botox", "massagem", "spa", "peeling", "laser", "estetica"],
    suggestedFeatures: [
      "Agendamento de Consultas de Estética",
      "Catálogo de Tratamentos Faciais & Corporais",
      "Venda de Produtos Skin Care",
    ],
    specificQuestions: [
      {
        question: "Necessita de avaliação de pele / tratamento inicial?",
        options: [
          "Sim, formulário de triagem estética inicial",
          "Apenas catálogo informativo de tratamentos",
        ],
      },
    ],
  },

  /* Saúde, Medicina & Pet Care */
  {
    id: "veterinaria",
    name: "Clínica Veterinária, Pet Shop & Banho/Tosquia",
    group: "Saúde, Medicina & Pet Care",
    icon: "Stethoscope",
    keywords: ["vet", "veterinaria", "cão", "gato", "petshop", "animais", "tosquia"],
    suggestedFeatures: [
      "Marcação de Consultas & Urgências 24h",
      "Serviços de Banhos & Tosquias",
      "Ficha Pet & Dicas de Cuidados",
    ],
    specificQuestions: [
      {
        question: "Pretende destaque para Urgências Veterinárias?",
        options: [
          "Sim, botão de chamada de Urgência 24h no topo",
          "Apenas marcações em horário normal",
        ],
      },
    ],
  },
  {
    id: "clinica-dentaria",
    name: "Clínica Dentária & Odontologia",
    group: "Saúde, Medicina & Pet Care",
    icon: "Activity",
    keywords: ["dentes", "dentista", "aparelho", "implante", "sorriso", "odonto"],
    suggestedFeatures: [
      "Marcação de Primeira Consulta",
      "Especialidades Dentárias & Corpo Médico",
      "Testemunhos Antes & Depois de Sorrisos",
    ],
    specificQuestions: [
      {
        question: "Como funciona a triagem do paciente?",
        options: [
          "Pedido de orçamento/avaliação de sorriso com foto",
          "Marcação direta de consulta de avaliação",
        ],
      },
    ],
  },

  /* Automóvel, Stands & Transportes */
  {
    id: "stand-carros",
    name: "Stand de Venda de Carros / Stand Auto",
    group: "Automóvel, Stands & Transportes",
    icon: "Car",
    keywords: ["carro", "veículo", "stand", "auto", "venda de carros", "automoveis", "seminovos"],
    suggestedFeatures: [
      "Stock de Veículos com Filtros Avançados",
      "Ficha Técnica Completa de Carros",
      "Simulador de Financiamento Auto",
      "Marcação de Test Drive via WhatsApp",
    ],
    specificQuestions: [
      {
        question: "Qual o volume aproximado do stock de carros?",
        options: [
          "Até 20 viaturas",
          "20 a 100 viaturas com filtros por marca/combustível/preço",
          "Mais de 100 viaturas + Simulador de crédito",
        ],
      },
    ],
  },
  {
    id: "oficina-detalhe",
    name: "Oficina Mecânica & Detalhe Automóvel (Detailing)",
    group: "Automóvel, Stands & Transportes",
    icon: "Wrench",
    keywords: ["oficina", "mecanico", "detalhe", "revisao", "pneus", "lavagem-auto"],
    suggestedFeatures: [
      "Marcação de Revisão & Checkup Automóvel",
      "Galeria de Detalhe, Polimento & PPF",
      "Estimativa de Serviço em Tempo Real",
    ],
    specificQuestions: [
      {
        question: "Pretende agendamento direto de serviços mecânicos/detalhe?",
        options: [
          "Sim, escolha de serviço, data e viatura",
          "Apenas formulário de pedido de orçamento",
        ],
      },
    ],
  },

  /* Imobiliária, Arquitetura & Casa */
  {
    id: "imobiliaria",
    name: "Agência Imobiliária & Mediação",
    group: "Imobiliária, Arquitetura & Casa",
    icon: "Home",
    keywords: ["casa", "apartamento", "imóvel", "venda", "arrendamento", "imobiliaria"],
    suggestedFeatures: [
      "Pesquisa de Imóveis (Venda/Arrendamento)",
      "Ficha do Imóvel & Visita Virtual 360°",
      "Contacto Direto do Consultor",
    ],
    specificQuestions: [
      {
        question: "Qual a funcionalidade chave para a pesquisa de imóveis?",
        options: [
          "Filtros por zona, preço, tipologia (T1, T2, T3) + Visita 360°",
          "Catálogo simples de empreendimentos com brochura PDF",
        ],
      },
    ],
  },
  {
    id: "arquitetura",
    name: "Estúdio de Arquitetura & Design de Interiores",
    group: "Imobiliária, Arquitetura & Casa",
    icon: "Compass",
    keywords: ["arquiteco", "projetos", "3d", "obras", "interiores", "decoracao"],
    suggestedFeatures: [
      "Portfólio de Projetos 3D & Fotos HD",
      "Filosofia de Arquitetura & Conceito",
      "Faseamento de Projetos & Briefing",
    ],
    specificQuestions: [
      {
        question: "Pretende formulário de briefing para novos projetos?",
        options: [
          "Sim, formulário interativo de briefing de arquitetura",
          "Apenas contacto por e-mail / telefone",
        ],
      },
    ],
  },

  /* Moda, Retalho & E-commerce */
  {
    id: "moda-vestuario",
    name: "Loja de Moda, Vestuário & Calçado",
    group: "Moda, Joalharia & Retalho",
    icon: "ShoppingBag",
    keywords: ["roupa", "vestuario", "sapatos", "moda", "loja", "ecommerce", "boutique"],
    suggestedFeatures: [
      "Loja Online / E-commerce Completo",
      "Lookbook de Coleções",
      "Guia de Tamanhos & Tabela de Medidas",
      "Pagamentos MBWay / Multibanco / Cartão",
    ],
    specificQuestions: [
      {
        question: "Como prefere receber os pagamentos e encomendas?",
        options: [
          "Loja Online completa com MBWay, Cartão & Envio CTT",
          "Catálogo no site com encomenda via WhatsApp",
        ],
      },
    ],
  },

  /* Tecnologia & Empresas */
  {
    id: "saas-tech",
    name: "Startup / Produto SaaS / Software & App",
    group: "Tecnologia & Serviços Profissionais",
    icon: "Cpu",
    keywords: ["saas", "software", "app", "startup", "plataforma", "ti", "tech"],
    suggestedFeatures: [
      "Hero de Produto com Mockups Interativos",
      "Tabela de Planos & Preços Mensais",
      "Integração API / Inscrição de Utilizadores",
    ],
    specificQuestions: [
      {
        question: "Qual o foco da conversão da landing page?",
        options: [
          "Criar Conta / Trial Gratuito de 14 dias",
          "Agendar Demonstração (Demo Call)",
        ],
      },
    ],
  },
  {
    id: "agencia-marketing",
    name: "Agência de Marketing Digital & Design UI/UX",
    group: "Tecnologia & Serviços Profissionais",
    icon: "Globe",
    keywords: ["agencia", "marketing", "publicidade", "socialmedia", "branding", "design"],
    suggestedFeatures: [
      "Estudos de Caso com Métricas de Resultados",
      "Equipa, Cultura & Serviços",
      "Formulário de Briefing de Projeto",
    ],
    specificQuestions: [
      {
        question: "Pretende formulário de diagnóstico / briefing prévio?",
        options: [
          "Sim, briefing interativo para qualificar potenciais clientes",
          "Contacto simples via e-mail e WhatsApp",
        ],
      },
    ],
  },

  /* General Fallback for Custom Categories */
  {
    id: "geral",
    name: "Serviços Gerais & Negócio Personalizado",
    group: "Geral",
    icon: "Sparkles",
    keywords: ["geral", "outro", "servico"],
    suggestedFeatures: [
      "Design Personalizado de Alta Conversão",
      "Integração WhatsApp Directo",
      "Formulário de Contacto Inteligente",
      "Localização & Presença Digital",
    ],
    specificQuestions: [
      {
        question: "Qual a forma ideal de atendimento de clientes?",
        options: [
          "Contacto direto via WhatsApp + Chamadas",
          "Formulário de pedido de proposta por e-mail",
        ],
      },
    ],
  },
];
