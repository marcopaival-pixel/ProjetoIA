import "server-only";

import type { ChildAILibraryTemplate } from "./types";
import {
  CHILD_AI_LIBRARY_TEMPLATES,
  getLibraryTemplate,
  filterLibraryTemplates,
} from "./templates";
import {
  getLabTemplateById,
  getPublishedLabTemplates,
} from "@/lib/specializations/template-bridge.server";

export async function getLibraryTemplateAsync(id: string): Promise<ChildAILibraryTemplate | null> {
  const local = getLibraryTemplate(id);
  if (local) return local;
  return getLabTemplateById(id);
}

export async function filterLibraryTemplatesAsync(params: {
  search?: string;
  category?: string;
  tag?: string;
}): Promise<ChildAILibraryTemplate[]> {
  const labTemplates = await getPublishedLabTemplates();
  const merged = [...CHILD_AI_LIBRARY_TEMPLATES, ...labTemplates];
  const search = params.search?.toLowerCase().trim() ?? "";
  const category = params.category ?? "Todos";

  return merged.filter((template) => {
    const matchesCategory =
      category === "Todos" || template.category === category;
    const matchesSearch =
      !search ||
      template.name.toLowerCase().includes(search) ||
      template.segment.toLowerCase().includes(search) ||
      template.description.toLowerCase().includes(search) ||
      template.tags.some((t) => t.includes(search));
    return matchesCategory && matchesSearch;
  });
}

export { filterLibraryTemplates, getLibraryTemplate };
