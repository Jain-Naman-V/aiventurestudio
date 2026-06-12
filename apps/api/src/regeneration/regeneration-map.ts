export const regenerationMap: Record<string, string[]> = {
  targetAudience: ["research", "validation", "competitors", "score", "founderFit", "roadmap"],
  audience: ["research", "validation", "competitors", "score", "founderFit", "roadmap"],
  budget: ["finance", "roadmap", "score", "founderFit"],
  pricing: ["finance", "score", "validation"],
  price: ["finance", "score", "validation"],
  marketing: ["marketing", "score", "validation"],
  channels: ["marketing", "score"],
  businessModel: ["research", "competitors", "validation", "finance", "score", "roadmap"],
  product: ["research", "competitors", "validation", "roadmap", "score"],
  location: ["research", "competitors", "validation", "founderFit"],
  default: ["score", "roadmap"]
};

export function affectedSectionsForChanges(changes: Record<string, unknown>) {
  const sections = new Set<string>();
  for (const key of Object.keys(changes)) {
    const normalized = key.replace(/\s+/g, "");
    for (const section of regenerationMap[normalized] ?? regenerationMap.default) sections.add(section);
  }
  return Array.from(sections);
}

