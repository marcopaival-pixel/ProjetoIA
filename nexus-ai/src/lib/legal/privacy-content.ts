import type { LucideIcon } from "lucide-react";
import {
  Shield,
  Lock,
  Eye,
  Scale,
  FileText,
  UserCheck,
  Cloud,
} from "lucide-react";

export const PRIVACY_META = {
  lastUpdated: "15 de junho de 2026",
  version: "2.0",
  company: "Paiva Tech Solutions",
  product: "Athenas IA",
  dpoEmail: "privacidade@paivatech.com.br",
  dpoPhone: "+55 (11) 4000-0000",
  lgpdChannel: "lgpd@paivatech.com.br",
} as const;

export const HERO_PILLARS: { icon: LucideIcon; label: string }[] = [
  { icon: Scale, label: "LGPD" },
  { icon: Shield, label: "Segurança" },
  { icon: Lock, label: "Criptografia" },
  { icon: Eye, label: "Transparência" },
];

export const SUMMARY_CARDS = [
  { icon: Lock, title: "Dados protegidos", description: "Criptografia em trânsito e em repouso" },
  { icon: Shield, title: "Ambiente seguro", description: "Infraestrutura com monitoramento contínuo" },
  { icon: FileText, title: "Conformidade com LGPD", description: "Lei Geral de Proteção de Dados (Lei 13.709/2018)" },
  { icon: UserCheck, title: "Controle total do usuário", description: "Acesse, corrija ou exclua seus dados" },
  { icon: Cloud, title: "Armazenamento seguro", description: "Backups automáticos e redundância" },
] as const;

export const SIDEBAR_NAV = [
  { id: "introducao", label: "Introdução" },
  { id: "dados-coletados", label: "Dados coletados" },
  { id: "como-usamos", label: "Como usamos os dados" },
  { id: "compartilhamento", label: "Compartilhamento" },
  { id: "seguranca", label: "Segurança" },
  { id: "inteligencia-artificial", label: "Uso de IA" },
  { id: "etica-digital", label: "Ética Digital" },
  { id: "direitos-usuario", label: "Direitos do usuário" },
  { id: "cookies", label: "Cookies" },
  { id: "lgpd", label: "LGPD" },
  { id: "contato", label: "Contato" },
] as const;

export const USER_RIGHTS = [
  "Solicitar acesso aos dados",
  "Corrigir informações",
  "Solicitar exclusão",
  "Exportar dados",
  "Revogar consentimento",
  "Solicitar revisão de decisões automatizadas",
] as const;

export const SECURITY_FEATURES = [
  { title: "Criptografia", description: "TLS 1.3 em trânsito e AES-256 em repouso para dados sensíveis." },
  { title: "Controle de acesso", description: "Permissões granulares por perfil, organização e módulo." },
  { title: "Logs de auditoria", description: "Registro de ações críticas para rastreabilidade e conformidade." },
  { title: "Backup automático", description: "Cópias de segurança periódicas com política de retenção definida." },
  { title: "Monitoramento", description: "Detecção de anomalias e alertas de segurança em tempo real." },
  { title: "Autenticação segura", description: "Senhas com hash seguro e suporte a autenticação multifator." },
] as const;

export const COOKIE_TYPES = [
  { type: "Essenciais", purpose: "Garantir o funcionamento básico da plataforma, sessão e segurança.", required: true },
  { type: "Analíticos", purpose: "Coletar estatísticas anônimas de uso para melhoria contínua.", required: false },
  { type: "Preferências", purpose: "Salvar configurações como tema, idioma e preferências de interface.", required: false },
] as const;

export const ETHICS_PRINCIPLES = [
  { title: "Transparência", description: "Comunicamos claramente como a IA processa e utiliza informações." },
  { title: "Segurança", description: "Proteção em camadas para dados empresariais e pessoais." },
  { title: "Privacidade por padrão", description: "Coletamos apenas o necessário para a finalidade declarada." },
  { title: "Controle humano", description: "Decisões críticas permanecem sob supervisão humana autorizada." },
  { title: "Uso responsável da IA", description: "Modelos treinados com governança, auditoria e limites éticos." },
  { title: "Proteção de dados empresariais", description: "Isolamento por organização e segregação entre IAs Filhas." },
] as const;

export const UPDATE_TIMELINE = [
  { date: "15/06/2026", version: "2.0", note: "Seção de IA, ética digital e painel de cookies." },
  { date: "10/01/2026", version: "1.1", note: "Atualização de direitos do titular e canal LGPD." },
  { date: "01/08/2025", version: "1.0", note: "Publicação inicial da política de privacidade." },
] as const;

export type PrivacySection = {
  id: string;
  title: string;
  content: string[];
  list?: string[];
  subsections?: { title: string; items: string[] }[];
};

export const PRIVACY_SECTIONS: PrivacySection[] = [
  {
    id: "introducao",
    title: "Introdução",
    content: [
      "A Paiva Tech Solutions, desenvolvedora da plataforma Athenas IA, está comprometida com a proteção da privacidade e dos dados pessoais de seus usuários, clientes, parceiros e visitantes.",
      "Esta Política de Privacidade descreve como coletamos, utilizamos, armazenamos, compartilhamos e protegemos suas informações, em conformidade com a Lei Geral de Proteção de Dados Pessoais (LGPD — Lei nº 13.709/2018) e demais normas aplicáveis.",
      "Ao utilizar a Athenas IA, você declara ter lido e compreendido esta política. Recomendamos a leitura integral deste documento.",
    ],
  },
  {
    id: "dados-coletados",
    title: "Dados coletados",
    content: [
      "Coletamos dados pessoais de forma transparente e proporcional às finalidades descritas nesta política. As categorias incluem:",
    ],
    list: [
      "Dados de identificação: nome, e-mail, telefone, CPF/CNPJ e cargo.",
      "Dados de autenticação: credenciais de acesso, tokens de sessão e logs de login.",
      "Dados empresariais: informações da organização, setor, processos e base de conhecimento.",
      "Dados de uso: interações com a plataforma, conversas com IAs, agendamentos e automações.",
      "Dados técnicos: endereço IP, tipo de navegador, dispositivo, sistema operacional e cookies.",
      "Dados de integração: informações provenientes de sistemas conectados mediante autorização.",
    ],
  },
  {
    id: "como-usamos",
    title: "Como usamos os dados",
    content: [
      "Utilizamos os dados pessoais para as seguintes finalidades legítimas:",
    ],
    list: [
      "Prestação e melhoria dos serviços da plataforma Athenas IA.",
      "Treinamento, operação e evolução das IAs Mãe e IAs Filhas autorizadas.",
      "Atendimento ao cliente, suporte técnico e comunicações operacionais.",
      "Segurança da informação, prevenção a fraudes e auditoria.",
      "Cumprimento de obrigações legais e regulatórias.",
      "Análises estatísticas agregadas e anonimizadas para aprimoramento do produto.",
    ],
    subsections: [
      {
        title: "Base legal (LGPD)",
        items: [
          "Execução de contrato ou procedimentos preliminares.",
          "Cumprimento de obrigação legal ou regulatória.",
          "Legítimo interesse, com avaliação de impacto quando aplicável.",
          "Consentimento do titular, quando exigido.",
        ],
      },
    ],
  },
  {
    id: "compartilhamento",
    title: "Compartilhamento de dados",
    content: [
      "A Paiva Tech Solutions não vende dados pessoais. O compartilhamento ocorre apenas nas hipóteses abaixo:",
    ],
    list: [
      "Prestadores de serviço e subprocessadores contratados (hospedagem, e-mail, pagamentos), sob cláusulas de confidencialidade e proteção de dados.",
      "Integrações autorizadas pelo cliente (WhatsApp, CRMs, calendários e ERPs).",
      "Autoridades públicas, mediante obrigação legal, ordem judicial ou requisição válida.",
      "Operações societárias (fusão, aquisição), com notificação aos titulares quando aplicável.",
    ],
  },
  {
    id: "seguranca",
    title: "Segurança da informação",
    content: [
      "Adotamos medidas técnicas e organizacionais adequadas para proteger os dados contra acesso não autorizado, perda, alteração ou divulgação indevida.",
      "Nossa abordagem de segurança inclui controles de acesso, criptografia, monitoramento, backups e políticas internas de governança de dados.",
    ],
  },
  {
    id: "inteligencia-artificial",
    title: "Uso de Inteligência Artificial",
    content: [
      "A Athenas IA utiliza modelos de inteligência artificial para processar informações e executar automações. Esta seção detalha como tratamos dados no contexto de IA:",
    ],
    list: [
      "Processamento de informações: a IA analisa textos, documentos e interações autorizadas para gerar respostas, automações e insights operacionais.",
      "Armazenamento: dados processados são armazenados em ambientes seguros, segregados por organização, com políticas de retenção definidas.",
      "IAs Filhas: cada IA Filha opera com o conhecimento e permissões específicas da empresa contratante, sem acesso cruzado entre clientes.",
      "IA Mãe: atua como núcleo de governança, treinamento e supervisão, sem compartilhar dados entre organizações distintas.",
      "Não divulgação: a IA não compartilha, vende ou expõe dados a terceiros sem autorização expressa do controlador (cliente) ou base legal.",
      "Aprendizagem contínua: melhorias baseadas em feedback aprovado pelo cliente, com opção de exclusão de dados do treinamento.",
      "Decisões automatizadas: o titular pode solicitar revisão humana de decisões que afetem significativamente seus direitos.",
    ],
  },
  {
    id: "etica-digital",
    title: "Compromisso da Athenas IA com a Ética Digital",
    content: [
      "A Athenas IA foi desenvolvida para ambientes corporativos que exigem confiança, responsabilidade e conformidade. Nossos princípios éticos orientam cada decisão de produto:",
    ],
  },
  {
    id: "direitos-usuario",
    title: "Direitos do usuário (titular dos dados)",
    content: [
      "Nos termos da LGPD, você possui os seguintes direitos em relação aos seus dados pessoais. Para exercê-los, utilize o canal de contato indicado nesta política:",
    ],
  },
  {
    id: "cookies",
    title: "Cookies e tecnologias similares",
    content: [
      "Utilizamos cookies e tecnologias similares para garantir o funcionamento da plataforma, lembrar preferências e, mediante consentimento, coletar estatísticas de uso.",
      "Você pode gerenciar suas preferências de cookies através do painel disponível nesta página ou nas configurações do seu navegador.",
    ],
  },
  {
    id: "lgpd",
    title: "LGPD — Lei Geral de Proteção de Dados",
    content: [
      "A Paiva Tech Solutions atua como controladora e/ou operadora de dados pessoais, conforme o contexto da relação com o titular, em conformidade com a LGPD.",
      "Mantemos registro das operações de tratamento, avaliações de impacto quando necessárias e canal dedicado para solicitações de titulares.",
      "Em caso de incidente de segurança com risco aos titulares, adotaremos as medidas de comunicação previstas na legislação aplicável.",
    ],
    list: [
      "Controlador: Paiva Tech Solutions — responsável pelas decisões sobre o tratamento.",
      "Operador: quando aplicável, processa dados em nome do controlador (cliente).",
      "Encarregado (DPO): ponto de contato para questões de privacidade e LGPD.",
      "Prazo de resposta: solicitações dos titulares são respondidas em até 15 dias, prorrogáveis conforme a LGPD.",
    ],
  },
  {
    id: "contato",
    title: "Contato e Encarregado de Dados (DPO)",
    content: [
      "Para dúvidas, solicitações de direitos do titular ou questões relacionadas à privacidade e proteção de dados, entre em contato:",
    ],
  },
];
