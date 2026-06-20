/** Mapeia templates da biblioteca para pacotes globais de conhecimento protegido. */
export const TEMPLATE_KNOWLEDGE_PACKAGES: Record<string, string> = {
  academy: "Academia Master",
  clinic: "Clinic Master",
  ecommerce: "E-commerce Master",
  realestate: "Real Estate Master",
  legal: "Legal Master",
  restaurant: "Restaurant Master",
};

export function getKnowledgePackageNameForTemplate(templateId: string): string | null {
  return TEMPLATE_KNOWLEDGE_PACKAGES[templateId] ?? null;
}
