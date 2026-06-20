import type { LucideIcon } from "lucide-react";
import {
  Brain,
  Building2,
  Calendar,
  ChartColumn,
  Dumbbell,
  GraduationCap,
  Headphones,
  Home,
  LayoutDashboard,
  Library,
  MessageSquare,
  Plug,
  RefreshCw,
  Shield,
  Sparkles,
  Stethoscope,
  Users,
  Workflow,
  Zap,
  Bot,
} from "lucide-react";

export const NAV_LINKS = [
  { href: "#sobre", label: "Plataforma" },
  { href: "#servicos", label: "Serviços" },
  { href: "#funcionalidades", label: "Funcionalidades" },
  { href: "#como-funciona", label: "Como Funciona" },
  { href: "#planos", label: "Planos" },
  { href: "#faq", label: "FAQ" },
] as const;

export const SERVICES = [
  {
    icon: Dumbbell,
    title: "IA para Academias",
    description:
      "Automatize matrículas, planos, horários e retenção de alunos com atendimento inteligente 24/7.",
    benefits: ["Redução de evasão", "Agendamento automático", "Campanhas de reativação"],
  },
  {
    icon: Stethoscope,
    title: "IA para Clínicas",
    description:
      "Confirmações, triagem inicial, agendamentos e follow-up pós-consulta com total conformidade.",
    benefits: ["Menos faltas", "Triagem inteligente", "Histórico centralizado"],
  },
  {
    icon: Home,
    title: "IA para Imobiliárias",
    description:
      "Qualifique leads, agende visitas e responda dúvidas sobre imóveis em tempo real.",
    benefits: ["Leads qualificados", "Respostas instantâneas", "Mais visitas agendadas"],
  },
  {
    icon: Building2,
    title: "IA para Escritórios",
    description:
      "Organize demandas, prazos e comunicação com clientes de forma profissional e escalável.",
    benefits: ["Produtividade elevada", "Atendimento padronizado", "Gestão de prioridades"],
  },
  {
    icon: Headphones,
    title: "IA para Empresas de Serviços",
    description:
      "Orçamentos, suporte, agendamentos e pós-venda automatizados com tom humano e preciso.",
    benefits: ["Conversão acelerada", "Suporte contínuo", "Experiência premium"],
  },
  {
    icon: Sparkles,
    title: "IA Personalizada",
    description:
      "Solução sob medida para qualquer segmento, treinada com a identidade e processos do seu negócio.",
    benefits: ["100% customizável", "Integração total", "Evolução contínua"],
  },
] as const;

export const FEATURES = [
  { icon: MessageSquare, title: "Atendimento Inteligente", description: "Respostas naturais, contextuais e alinhadas à sua marca." },
  { icon: Bot, title: "WhatsApp Integrado", description: "Converse com clientes no canal que eles mais utilizam." },
  { icon: Calendar, title: "Agendamentos", description: "Marcações automáticas com confirmação e lembretes inteligentes." },
  { icon: Users, title: "Gestão de Clientes", description: "CRM integrado com histórico completo de interações." },
  { icon: ChartColumn, title: "Relatórios Inteligentes", description: "Métricas de desempenho, conversão e produtividade em tempo real." },
  { icon: Library, title: "Base de Conhecimento", description: "Centralize documentos, FAQs e procedimentos da empresa." },
  { icon: Brain, title: "Aprendizagem Contínua", description: "Sua IA evolui com cada interação e feedback aprovado." },
  { icon: LayoutDashboard, title: "Dashboard Administrativo", description: "Painel completo para monitorar, configurar e escalar operações." },
  { icon: Workflow, title: "Automações", description: "Fluxos inteligentes que executam tarefas repetitivas automaticamente." },
  { icon: Users, title: "Multiusuários", description: "Equipes com permissões, papéis e colaboração em tempo real." },
  { icon: Plug, title: "Integração com Sistemas", description: "Conecte ERPs, CRMs, calendários e ferramentas do seu ecossistema." },
] as const;

export const STEPS = [
  {
    step: "01",
    title: "Conhecemos sua empresa",
    description: "Mapeamos processos, público, tom de voz e objetivos de negócio.",
  },
  {
    step: "02",
    title: "Treinamos sua IA Filha",
    description: "A IA Mãe cria e especializa uma inteligência exclusiva para seu segmento.",
  },
  {
    step: "03",
    title: "Integramos ao seu sistema",
    description: "Conectamos WhatsApp, calendários, CRM e demais ferramentas existentes.",
  },
  {
    step: "04",
    title: "Sua IA começa a trabalhar",
    description: "Atendimento, agendamentos e automações operando 24 horas por dia.",
  },
] as const;

export const PLANS = [
  {
    id: "start",
    name: "Start",
    price: "R$ 497",
    period: "/mês",
    description: "Ideal para pequenas empresas iniciando com IA.",
    popular: false,
    cta: "Começar agora",
    features: [
      "1 IA Filha especializada",
      "Até 2.000 conversas/mês",
      "WhatsApp integrado",
      "Agendamentos automáticos",
      "Base de conhecimento",
      "Dashboard básico",
      "Suporte por e-mail",
    ],
  },
  {
    id: "business",
    name: "Business",
    price: "R$ 997",
    period: "/mês",
    description: "O plano mais escolhido por empresas em crescimento.",
    popular: true,
    cta: "Solicitar demonstração",
    features: [
      "Até 3 IAs Filhas",
      "Até 10.000 conversas/mês",
      "WhatsApp + Web integrados",
      "Automações avançadas",
      "Relatórios inteligentes",
      "Multiusuários (até 10)",
      "Integrações com sistemas",
      "Suporte prioritário",
    ],
  },
  {
    id: "enterprise",
    name: "Enterprise",
    price: "Sob consulta",
    period: "",
    description: "Para operações complexas que exigem escala e personalização total.",
    popular: false,
    cta: "Falar com especialista",
    features: [
      "IAs Filhas ilimitadas",
      "Conversas ilimitadas",
      "IA Mãe dedicada",
      "Integrações customizadas",
      "SLA e suporte 24/7",
      "Treinamento da equipe",
      "Governança e auditoria",
      "Implantação assistida",
    ],
  },
] as const;

export const COMPARISON_ROWS = [
  { metric: "Tempo", without: "Horas em tarefas repetitivas", with: "Até 70% de economia de tempo" },
  { metric: "Atendimento", without: "Limitado ao horário comercial", with: "24/7 com resposta instantânea" },
  { metric: "Produtividade", without: "Equipe sobrecarregada", with: "Foco em atividades estratégicas" },
  { metric: "Conversão", without: "Leads perdidos por demora", with: "Qualificação e fechamento acelerados" },
  { metric: "Organização", without: "Informações dispersas", with: "Dados centralizados e inteligentes" },
] as const;

export const TESTIMONIALS = [
  {
    name: "Mariana Costa",
    role: "Diretora, FitPro Academias",
    content:
      "A Athenas IA transformou nosso atendimento. Reduzimos 60% do tempo em confirmações e aumentamos as matrículas em 35%.",
    rating: 5,
  },
  {
    name: "Dr. Rafael Mendes",
    role: "Sócio, Clínica Vida Plena",
    content:
      "Nossos pacientes recebem respostas imediatas e os agendamentos ficaram muito mais organizados. A equipe ganhou tempo para o que importa.",
    rating: 5,
  },
  {
    name: "Carlos Almeida",
    role: "CEO, Prime Imóveis",
    content:
      "Qualificamos leads automaticamente e agendamos visitas sem intervenção humana. O ROI foi visível já no primeiro mês.",
    rating: 5,
  },
] as const;

export const FAQ_ITEMS = [
  {
    question: "Como funciona a Athenas IA?",
    answer:
      "A plataforma utiliza uma IA Mãe que cria e gerencia IAs Filhas especializadas para cada negócio. Cada IA Filha é treinada com o conhecimento, processos e identidade da sua empresa, operando de forma autônoma e contínua.",
  },
  {
    question: "Preciso instalar algum software?",
    answer:
      "Não. A Athenas IA é 100% em nuvem. Você acessa pelo navegador e integramos com WhatsApp e demais sistemas sem necessidade de instalação local.",
  },
  {
    question: "Quanto tempo leva para implementar?",
    answer:
      "A implementação padrão leva de 7 a 14 dias, incluindo mapeamento, treinamento da IA Filha, integrações e testes. Projetos Enterprise podem ter cronogramas personalizados.",
  },
  {
    question: "Posso personalizar a IA para meu negócio?",
    answer:
      "Sim. Personalizamos tom de voz, fluxos, base de conhecimento, automações e integrações. Cada IA Filha é única e reflete a identidade da sua empresa.",
  },
  {
    question: "A IA aprende com o tempo?",
    answer:
      "Sim. A Athenas IA possui aprendizagem contínua supervisionada. Novas interações e feedbacks aprovados refinam as respostas e melhoram a precisão ao longo do tempo.",
  },
] as const;

export const ABOUT_PILLARS: {
  icon: LucideIcon;
  title: string;
  description: string;
}[] = [
  {
    icon: Brain,
    title: "O que é a Athenas IA",
    description:
      "Plataforma premium de inteligência artificial empresarial que automatiza atendimento, vendas, agendamentos e operações com precisão e escala.",
  },
  {
    icon: Shield,
    title: "IA Mãe",
    description:
      "Núcleo central que governa, treina e evolui todas as IAs Filhas, garantindo consistência, segurança e performance em toda a operação.",
  },
  {
    icon: GraduationCap,
    title: "IAs Filhas",
    description:
      "Assistentes especializados por segmento ou departamento, treinados com o conhecimento exclusivo de cada cliente.",
  },
  {
    icon: Zap,
    title: "Benefícios para empresas",
    description:
      "Mais conversões, menos custos operacionais, atendimento impecável e decisões baseadas em dados — tudo com tecnologia de ponta.",
  },
];

export const FOOTER_LINKS = {
  produto: [
    { href: "#sobre", label: "Plataforma" },
    { href: "#servicos", label: "Serviços" },
    { href: "#funcionalidades", label: "Funcionalidades" },
    { href: "#planos", label: "Planos" },
  ],
  empresa: [
    { href: "#como-funciona", label: "Como Funciona" },
    { href: "#faq", label: "FAQ" },
    { href: "mailto:contato@paivatech.com.br", label: "Contato" },
  ],
  legal: [
    { href: "/privacidade", label: "Política de Privacidade" },
    { href: "/termos", label: "Termos de Uso" },
  ],
} as const;

export const SOCIAL_LINKS = [
  { href: "https://linkedin.com", label: "LinkedIn" },
  { href: "https://instagram.com", label: "Instagram" },
  { href: "https://youtube.com", label: "YouTube" },
] as const;
