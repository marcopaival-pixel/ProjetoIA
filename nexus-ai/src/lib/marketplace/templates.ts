export type MarketplaceTemplate = {
  id: string;
  name: string;
  segment: string;
  description: string;
  icon: string;
  color: string;
  systemPrompt: string;
  features: string[];
  isPopular?: boolean;
  isFree?: boolean;
};

export {
  CHILD_AI_LIBRARY_TEMPLATES as MARKETPLACE_TEMPLATES,
  getLibraryTemplate as getMarketplaceTemplate,
} from "@/lib/child-ai-library/templates";
