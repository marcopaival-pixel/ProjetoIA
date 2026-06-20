export type ChildAILibraryCategory =
  | "Academia & Fitness"
  | "Saúde & Clínicas"
  | "Educação"
  | "E-commerce & Varejo"
  | "Imóveis"
  | "Jurídico"
  | "Financeiro"
  | "Tecnologia"
  | "RH & Recrutamento"
  | "Turismo & Hospedagem"
  | "Restaurantes & Delivery"
  | "Automotivo";

export type UpdatePolicy = "auto" | "manual" | "notify";

export type ChildAILibraryTemplate = {
  id: string;
  name: string;
  slug: string;
  segment: string;
  category: ChildAILibraryCategory;
  description: string;
  longDescription: string;
  icon: string;
  color: string;
  accentColor: string;
  systemPrompt: string;
  personality: string;
  tone: string;
  features: string[];
  tags: string[];
  suggestedIntegrations: string[];
  defaultAvatarId: string;
  version: string;
  rating: number;
  installs: number;
  isPopular?: boolean;
  isNew?: boolean;
  isFree?: boolean;
  motherInheritance: {
    inheritKnowledge: boolean;
    inheritPersonality: boolean;
    inheritVoice: boolean;
  };
  updatePolicy: UpdatePolicy;
  faq?: { question: string; answer: string }[];
};

export type AvatarPreset = {
  id: string;
  label: string;
  description: string;
  avatarType: "SPHERE" | "AVATAR_2D" | "AVATAR_3D";
  previewColor: string;
  icon: string;
  config?: Record<string, unknown>;
};

export type PersonalityPreset = {
  id: string;
  label: string;
  description: string;
  tone: string;
  traits: string[];
};

export type CreateChildAIFromLibraryInput = {
  templateId: string;
  name: string;
  avatarId: string;
  personalityId: string;
  customPersonality?: string;
  primaryColor: string;
  accentColor: string;
  integrations: string[];
  inheritMotherAI: {
    knowledge: boolean;
    personality: boolean;
    voice: boolean;
  };
  updatePolicy: UpdatePolicy;
  language?: string;
};

export type ChildAILibraryConfig = {
  library: {
    templateId: string;
    templateVersion: string;
    templateName: string;
    installedAt: string;
    updatePolicy: UpdatePolicy;
    inheritMotherAI: {
      knowledge: boolean;
      personality: boolean;
      voice: boolean;
    };
    integrations: string[];
    auditTrail: {
      action: string;
      timestamp: string;
      userId?: string;
    }[];
  };
};
