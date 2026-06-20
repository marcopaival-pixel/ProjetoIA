import type { LucideIcon } from "lucide-react";
import {
  FileText,
  Lock,
  Bot,
  Scale,
  Ban,
  Shield,
  Gavel,
  CreditCard,
  Cpu,
  AlertTriangle,
} from "lucide-react";

export const TERMS_META = {
  lastUpdated: "15 de junho de 2026",
  version: "1.0",
  company: "Paiva Tech Solutions",
  product: "Athenas IA",
  legalEmail: "juridico@paivatech.com.br",
  lgpdChannel: "lgpd@paivatech.com.br",
  supportEmail: "contato@paivatech.com.br",
  supportPhone: "+55 (11) 4000-0000",
} as const;

export const SIDEBAR_NAV = [
  { id: "aceitacao", label: "Aceitação dos Termos" },
  { id: "cadastro-conta", label: "Cadastro e Conta" },
  { id: "assinaturas", label: "Assinaturas e Pagamentos" },
  { id: "uso-plataforma", label: "Uso da Plataforma" },
  { id: "ia-mae-filhas", label: "IA Mãe e IAs Filhas" },
  { id: "responsabilidades", label: "Responsabilidades do Usuário" },
  { id: "limitacoes", label: "Limitações de Responsabilidade" },
  { id: "propriedade-intelectual", label: "Propriedade Intelectual" },
  { id: "suspensao-cancelamento", label: "Suspensão e Cancelamento" },
  { id: "alteracoes", label: "Alterações dos Termos" },
  { id: "contato", label: "Contato" },
] as const;

export const SUMMARY_CARDS = [
  {
    icon: FileText,
    title: "Aceitação dos Termos",
    description: "Ao usar a plataforma, você concorda com estas regras",
  },
  {
    icon: Lock,
    title: "Segurança da Conta",
    description: "Proteja suas credenciais e ative autenticação em dois fatores",
  },
  {
    icon: Bot,
    title: "Uso da Inteligência Artificial",
    description: "A IA auxilia decisões, mas a responsabilidade final é sua",
  },
  {
    icon: Scale,
    title: "Responsabilidades",
    description: "Uso ético, legal e conforme as permissões da sua organização",
  },
  {
    icon: Ban,
    title: "Condutas Proibidas",
    description: "Atividades que violam a segurança e a integridade da plataforma",
  },
  {
    icon: Shield,
    title: "Proteção de Dados",
    description: "Tratamento de dados em conformidade com a LGPD",
  },
] as const;

export const PLATFORM_FEATURES = [
  {
    title: "Plataforma SaaS",
    description:
      "Solução 100% em nuvem, acessível via navegador, sem necessidade de instalação local.",
  },
  {
    title: "Sistema de IA corporativa",
    description:
      "Inteligência artificial projetada para operações empresariais, com governança e auditoria.",
  },
  {
    title: "IA Mãe",
    description:
      "Núcleo central que governa, treina e supervisiona todas as IAs Filhas da plataforma.",
  },
  {
    title: "IAs Filhas especializadas",
    description:
      "Assistentes personalizados por segmento, departamento ou processo de cada cliente.",
  },
  {
    title: "Central Nexus",
    description:
      "Painel unificado para gestão de conversas, automações, integrações e métricas.",
  },
  {
    title: "Biblioteca Global",
    description:
      "Repositório centralizado de conhecimento, documentos e bases de treinamento autorizadas.",
  },
  {
    title: "Universidade Athenas",
    description:
      "Ambiente de capacitação, onboarding e evolução contínua das equipes que utilizam a plataforma.",
  },
] as const;

export const PROHIBITED_CONDUCT = [
  { icon: Ban, title: "Tentar invadir sistemas", description: "Acesso não autorizado a infraestrutura, contas ou dados." },
  { icon: Cpu, title: "Engenharia reversa", description: "Desmontar, copiar ou reproduzir código, modelos ou algoritmos." },
  { icon: Lock, title: "Compartilhar credenciais", description: "Repassar login, senhas ou tokens a terceiros não autorizados." },
  { icon: AlertTriangle, title: "Enviar malware", description: "Upload ou distribuição de vírus, worms ou código malicioso." },
  { icon: Gavel, title: "Utilizar para atividades ilegais", description: "Fraude, assédio, discriminação ou qualquer conduta ilícita." },
  { icon: Ban, title: "Sobrecarregar a infraestrutura", description: "Ataques de negação de serviço, scraping abusivo ou uso automatizado não autorizado." },
  { icon: CreditCard, title: "Utilizar a IA para fraudes", description: "Manipulação de informações, identidades falsas ou práticas enganosas." },
] as const;

export const AI_PRINCIPLES = [
  {
    title: "Transparência",
    description: "Comunicamos de forma clara como a IA processa informações e gera respostas.",
  },
  {
    title: "Segurança",
    description: "Camadas de proteção para dados empresariais, pessoais e operacionais.",
  },
  {
    title: "Supervisão Humana",
    description: "Decisões críticas exigem validação humana autorizada pelo cliente.",
  },
  {
    title: "Privacidade",
    description: "Coleta e uso de dados limitados ao necessário, com segregação por organização.",
  },
  {
    title: "Ética Digital",
    description: "Uso responsável da IA, sem manipulação, discriminação ou práticas abusivas.",
  },
  {
    title: "Aprendizagem Controlada",
    description: "Evolução dos modelos com governança, auditoria e aprovação do cliente.",
  },
  {
    title: "Conformidade Legal",
    description: "Operação alinhada à LGPD e demais normas aplicáveis no Brasil.",
  },
] as const;

export const SUBSCRIPTION_PLANS = [
  {
    name: "Start",
    price: "R$ 497/mês",
    note: "Ideal para pequenas empresas iniciando com IA.",
  },
  {
    name: "Business",
    price: "R$ 997/mês",
    note: "Plano completo para empresas em crescimento.",
  },
  {
    name: "Enterprise",
    price: "Sob consulta",
    note: "Operações complexas com SLA, governança e personalização total.",
  },
] as const;

export const UPDATE_TIMELINE = [
  {
    date: "15/06/2026",
    version: "1.0",
    note: "Publicação inicial dos Termos de Uso da plataforma Athenas IA.",
  },
] as const;

export type TermsSection = {
  id: string;
  title: string;
  content: string[];
  list?: string[];
  subsections?: { title: string; items: string[] }[];
  accordion?: { title: string; content: string[] }[];
};

export const TERMS_SECTIONS: TermsSection[] = [
  {
    id: "aceitacao",
    title: "Aceitação dos Termos",
    content: [
      "Estes Termos de Uso regulam o acesso e a utilização da plataforma Athenas IA, desenvolvida e operada pela Paiva Tech Solutions.",
      "Ao criar uma conta, acessar ou utilizar qualquer funcionalidade da plataforma, você declara ter lido, compreendido e concordado integralmente com estes Termos, com a Política de Privacidade e demais políticas aplicáveis.",
      "Se você utiliza a plataforma em nome de uma empresa ou organização, declara possuir poderes para vinculá-la a estes Termos.",
      "Caso não concorde com qualquer disposição, você não deve utilizar os serviços da Athenas IA.",
    ],
  },
  {
    id: "cadastro-conta",
    title: "Cadastro e Conta",
    content: [
      "Para utilizar a plataforma, é necessário criar uma conta com informações verdadeiras, completas e atualizadas. Você é responsável por manter seus dados cadastrais corretos.",
    ],
    list: [
      "Responsabilidade pela senha: você é integralmente responsável pela confidencialidade de suas credenciais de acesso.",
      "Autenticação em dois fatores (2FA): recomendamos e, em planos aplicáveis, exigimos o uso de 2FA para proteção adicional da conta.",
      "Proibição de compartilhamento: é vedado compartilhar login, senhas ou tokens de acesso com terceiros não autorizados pela sua organização.",
      "Responsabilidade por atividades: todas as ações realizadas em sua conta são de sua responsabilidade, salvo comprovação de acesso não autorizado comunicado prontamente.",
      "Notificação de incidentes: informe imediatamente a Paiva Tech Solutions sobre qualquer uso suspeito ou não autorizado de sua conta.",
    ],
  },
  {
    id: "assinaturas",
    title: "Assinaturas e Pagamentos",
    content: [
      "A Athenas IA opera em modelo de assinatura (SaaS), com planos e recursos descritos no site e em propostas comerciais. Os valores, limites e funcionalidades podem variar conforme o plano contratado.",
    ],
    accordion: [
      {
        title: "Planos disponíveis",
        content: [
          "Start — R$ 497/mês: ideal para pequenas empresas, com recursos essenciais de IA Filha, WhatsApp e agendamentos.",
          "Business — R$ 997/mês: plano completo para empresas em crescimento, com múltiplas IAs Filhas e automações avançadas.",
          "Enterprise — sob consulta: solução personalizada com SLA, governança, integrações customizadas e suporte dedicado.",
          "Detalhes completos de cada plano estão disponíveis na landing page e podem ser atualizados mediante aviso prévio.",
        ],
      },
      {
        title: "Renovação automática",
        content: [
          "Salvo disposição contrária no contrato específico, as assinaturas são renovadas automaticamente ao final de cada ciclo de faturamento (mensal ou anual).",
          "A cobrança será processada pelo método de pagamento cadastrado, na data de renovação.",
        ],
      },
      {
        title: "Cancelamento",
        content: [
          "Você pode solicitar o cancelamento a qualquer momento pelos canais de suporte ou painel administrativo, conforme disponibilidade do seu plano.",
          "O cancelamento produz efeitos ao final do período já pago, salvo acordo diverso. Não há reembolso proporcional de períodos parcialmente utilizados, exceto quando exigido por lei.",
        ],
      },
      {
        title: "Reembolsos",
        content: [
          "Reembolsos são avaliados caso a caso, conforme política comercial vigente e legislação aplicável (incluindo o Código de Defesa do Consumidor, quando aplicável).",
          "Em caso de indisponibilidade prolongada atribuível à Paiva Tech Solutions, créditos ou extensões de assinatura podem ser concedidos conforme SLA contratado.",
        ],
      },
      {
        title: "Inadimplência",
        content: [
          "O não pagamento na data de vencimento pode resultar em suspensão temporária do acesso, limitação de funcionalidades e, após prazo de tolerância, encerramento da conta.",
          "Valores em atraso podem ser corrigidos conforme contrato e legislação aplicável.",
        ],
      },
    ],
  },
  {
    id: "uso-plataforma",
    title: "Uso da Plataforma",
    content: [
      "A Athenas IA é uma plataforma SaaS de inteligência artificial corporativa que integra automação, atendimento, gestão de conhecimento e operações empresariais em um ecossistema unificado.",
    ],
    subsections: [
      {
        title: "Sobre a Plataforma Athenas IA",
        items: [
          "Plataforma SaaS acessível via navegador, sem instalação local.",
          "Sistema de IA corporativa com governança, auditoria e segregação por organização.",
          "IA Mãe: núcleo de supervisão, treinamento e evolução das inteligências.",
          "IAs Filhas: assistentes especializados e personalizados por cliente.",
          "Central Nexus: painel unificado de gestão operacional.",
          "Biblioteca Global: repositório centralizado de conhecimento autorizado.",
          "Universidade Athenas: ambiente de capacitação e onboarding contínuo.",
        ],
      },
      {
        title: "Uso da Inteligência Artificial",
        items: [
          "A IA gera respostas, automações e insights de forma automática com base nos dados e permissões configurados.",
          "O usuário permanece responsável por todas as decisões tomadas com base nas saídas da IA.",
          "As respostas podem conter imprecisões, omissões ou informações desatualizadas — valide antes de agir.",
          "Recomendamos supervisão humana obrigatória em decisões críticas: financeiras, jurídicas, médicas, de segurança ou compliance.",
          "A Paiva Tech Solutions não garante resultados específicos derivados do uso da IA.",
        ],
      },
      {
        title: "Disponibilidade do Serviço",
        items: [
          "A plataforma passa por atualizações, melhorias e manutenções programadas ou emergenciais.",
          "Podem ocorrer indisponibilidades temporárias por fatores técnicos, de terceiros ou force majeure.",
          "Planos Enterprise podem incluir SLA (Acordo de Nível de Serviço) com metas de disponibilidade e tempos de resposta definidos contratualmente.",
          "Comunicaremos manutenções programadas com antecedência razoável, quando possível.",
        ],
      },
    ],
  },
  {
    id: "ia-mae-filhas",
    title: "IA Mãe e IAs Filhas",
    content: [
      "A arquitetura da Athenas IA é baseada em uma IA Mãe central e IAs Filhas especializadas, operando com segregação e governança por organização.",
    ],
    list: [
      "IAs Filhas funcionam de forma personalizada, com tom de voz, conhecimento e fluxos específicos de cada cliente.",
      "Podem acessar apenas dados autorizados e configurados pela empresa contratante.",
      "Atuam conforme permissões definidas por perfil, módulo e integração.",
      "Não executam ações externas (envio de mensagens, alterações em sistemas, transações) sem autorização configurada.",
      "A IA Mãe supervisiona, treina e evolui as IAs Filhas sem compartilhar dados entre organizações distintas.",
      "Melhorias e aprendizagem contínua ocorrem com governança e, quando aplicável, aprovação do cliente.",
    ],
  },
  {
    id: "responsabilidades",
    title: "Responsabilidades do Usuário",
    content: [
      "Ao utilizar a Athenas IA, você se compromete a usar a plataforma de forma ética, legal e conforme estes Termos e as políticas da sua organização.",
    ],
    list: [
      "Garantir que o uso da plataforma esteja em conformidade com leis aplicáveis, incluindo LGPD, Marco Civil da Internet e normas setoriais.",
      "Obter consentimentos e bases legais necessários para tratamento de dados de terceiros inseridos na plataforma.",
      "Não utilizar a IA para gerar conteúdo ilegal, difamatório, discriminatório ou que viole direitos de terceiros.",
      "Revisar e validar outputs da IA antes de tomar decisões com impacto significativo.",
      "Manter backups de dados críticos inseridos na plataforma, quando aplicável ao seu processo.",
    ],
  },
  {
    id: "limitacoes",
    title: "Limitações de Responsabilidade",
    content: [
      "A plataforma Athenas IA fornece suporte inteligente e ferramentas de automação, porém não garante resultados financeiros, comerciais, operacionais ou jurídicos específicos.",
      "Na máxima extensão permitida pela legislação aplicável, a Paiva Tech Solutions não se responsabiliza por:",
    ],
    list: [
      "Decisões tomadas pelo usuário com base em outputs da IA, sem validação adequada.",
      "Lucros cessantes, perda de receita, oportunidades de negócio ou danos indiretos.",
      "Falhas de integrações de terceiros (WhatsApp, CRMs, ERPs, gateways de pagamento).",
      "Interrupções causadas por force majeure, ataques externos ou mau uso da plataforma.",
      "Conteúdo inserido, gerado ou compartilhado pelo usuário ou por terceiros autorizados.",
    ],
    accordion: [
      {
        title: "Limitação de valor",
        content: [
          "Em qualquer hipótese, a responsabilidade total da Paiva Tech Solutions limita-se ao valor pago pelo usuário nos 12 (doze) meses anteriores ao evento que deu origem à reclamação, salvo disposição legal em contrário.",
        ],
      },
    ],
  },
  {
    id: "propriedade-intelectual",
    title: "Propriedade Intelectual",
    content: [
      "Todos os direitos de propriedade intelectual relacionados à plataforma Athenas IA pertencem à Paiva Tech Solutions ou a seus licenciadores. Isso inclui, sem limitação:",
    ],
    list: [
      "Marca Athenas IA e marca Paiva Tech Solutions.",
      "Interface, design, layout e experiência do usuário.",
      "Código-fonte, algoritmos, modelos de IA e documentação técnica.",
      "Logos, ícones, textos institucionais e materiais de marketing.",
      "Bases de conhecimento proprietárias e metodologias de treinamento.",
    ],
    subsections: [
      {
        title: "Licença de uso",
        items: [
          "Concedemos ao usuário licença limitada, não exclusiva, intransferível e revogável para utilizar a plataforma durante a vigência da assinatura.",
          "É proibida a reprodução, modificação, distribuição ou criação de obras derivadas sem autorização expressa por escrito.",
        ],
      },
      {
        title: "Conteúdo do usuário",
        items: [
          "O usuário mantém a titularidade sobre os dados e conteúdos que inserir na plataforma.",
          "Concede à Paiva Tech Solutions licença para processar esse conteúdo exclusivamente para prestação dos serviços contratados.",
        ],
      },
    ],
  },
  {
    id: "suspensao-cancelamento",
    title: "Suspensão e Cancelamento",
    content: [
      "A Paiva Tech Solutions reserva-se o direito de suspender ou encerrar contas que violem estes Termos, representem risco à segurança ou à operação da plataforma.",
    ],
    accordion: [
      {
        title: "Como cancelar",
        content: [
          "O titular da conta ou administrador autorizado pode solicitar cancelamento pelos canais de suporte ou painel administrativo.",
          "Após o cancelamento, o acesso é encerrado ao final do período contratado, salvo disposição diversa.",
        ],
      },
      {
        title: "Suspensão por violação",
        content: [
          "Contas podem ser suspensas imediatamente em caso de violação grave destes Termos, condutas proibidas, inadimplência ou ordem de autoridade competente.",
          "Tentaremos notificar o usuário sobre a suspensão e o motivo, salvo quando a notificação comprometer investigações de segurança.",
        ],
      },
      {
        title: "Encerramento por fraude",
        content: [
          "Contas envolvidas em fraude, uso abusivo da IA, tentativas de invasão ou atividades ilegais serão encerradas permanentemente.",
          "A Paiva Tech Solutions poderá cooperar com autoridades e adotar medidas legais cabíveis.",
        ],
      },
      {
        title: "Retenção de dados após encerramento",
        content: [
          "Dados poderão ser retidos pelo prazo necessário para cumprimento de obrigações legais, resolução de disputas e backup de segurança, conforme a Política de Privacidade.",
        ],
      },
    ],
  },
  {
    id: "alteracoes",
    title: "Alterações dos Termos",
    content: [
      "A Paiva Tech Solutions pode atualizar estes Termos de Uso periodicamente para refletir mudanças legais, operacionais ou de produto.",
      "Alterações relevantes serão comunicadas por e-mail, aviso na plataforma ou outros meios razoáveis, com antecedência mínima de 15 (quinze) dias, quando aplicável.",
      "O uso continuado da plataforma após a entrada em vigor das alterações constitui aceitação dos novos Termos.",
      "Se você não concordar com as alterações, deverá encerrar sua conta antes da data de vigência.",
    ],
    subsections: [
      {
        title: "Foro e Legislação Aplicável",
        items: [
          "Estes Termos são regidos pelas leis da República Federativa do Brasil.",
          "O tratamento de dados pessoais observa a Lei Geral de Proteção de Dados (LGPD — Lei nº 13.709/2018) e demais normas aplicáveis.",
          "Fica eleito o foro da Comarca de São Paulo, Estado de São Paulo, para dirimir quaisquer controvérsias, com renúncia a qualquer outro, por mais privilegiado que seja, salvo disposição legal imperativa em contrário.",
        ],
      },
    ],
  },
  {
    id: "contato",
    title: "Contato Jurídico",
    content: [
      "Para dúvidas sobre estes Termos de Uso, questões jurídicas, exercício de direitos ou comunicações formais, entre em contato:",
    ],
  },
];

export function estimateReadingTimeMinutes(): number {
  const text = TERMS_SECTIONS.flatMap((section) => [
    section.title,
    ...section.content,
    ...(section.list ?? []),
    ...(section.subsections?.flatMap((sub) => [sub.title, ...sub.items]) ?? []),
    ...(section.accordion?.flatMap((item) => [item.title, ...item.content]) ?? []),
  ]).join(" ");

  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.max(8, Math.ceil(words / 200));
}
