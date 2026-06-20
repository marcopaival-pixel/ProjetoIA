import type { PackageAccessLevel } from "@prisma/client";

export type DefaultCategoryNode = {
  name: string;
  slug: string;
  children?: DefaultCategoryNode[];
};

export type DefaultPackageSeed = {
  name: string;
  segment: string;
  description: string;
  accessLevel: PackageAccessLevel;
  categories: DefaultCategoryNode[];
};

export const DEFAULT_GLOBAL_PACKAGES: DefaultPackageSeed[] = [
  {
    name: "Academia Master",
    segment: "Academia",
    description: "Base protegida para IAs Filhas de academias e fitness.",
    accessLevel: "PUBLIC",
    categories: [
      { name: "Treinos", slug: "treinos" },
      { name: "Nutrição", slug: "nutricao" },
      { name: "Gestão", slug: "gestao" },
    ],
  },
  {
    name: "Clinic Master",
    segment: "Clínica",
    description: "Atendimento, agendamento e convênios para clínicas.",
    accessLevel: "PUBLIC",
    categories: [
      { name: "Atendimento", slug: "atendimento" },
      { name: "Agendamento", slug: "agendamento" },
      { name: "Convênios", slug: "convenios" },
    ],
  },
  {
    name: "Real Estate Master",
    segment: "Imobiliária",
    description: "Locação, venda e contratos imobiliários.",
    accessLevel: "PUBLIC",
    categories: [
      { name: "Locação", slug: "locacao" },
      { name: "Venda", slug: "venda" },
      { name: "Contratos", slug: "contratos" },
    ],
  },
  {
    name: "Restaurant Master",
    segment: "Restaurante",
    description: "Cardápio, estoque e delivery.",
    accessLevel: "PUBLIC",
    categories: [
      { name: "Cardápio", slug: "cardapio" },
      { name: "Estoque", slug: "estoque" },
      { name: "Delivery", slug: "delivery" },
    ],
  },
  {
    name: "Legal Master",
    segment: "Jurídico",
    description: "Contratos, compliance e atendimento jurídico.",
    accessLevel: "INTERNAL",
    categories: [
      { name: "Contratos", slug: "contratos" },
      { name: "Compliance", slug: "compliance" },
      { name: "Atendimento", slug: "atendimento" },
    ],
  },
];
