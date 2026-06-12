import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { ResearchData, Source } from "@aivs/shared";

type TavilyResult = {
  title?: string;
  url?: string;
  content?: string;
};

type TavilyResponse = {
  answer?: string;
  results?: TavilyResult[];
};

@Injectable()
export class ResearchService {
  constructor(private readonly config: ConfigService) {}

  async researchOpportunity(idea: string): Promise<ResearchData> {
    const queries = [
      `${idea} startup market demand competitors recent trends`,
      `${idea} user pain points market validation`,
      `${idea} pricing competitors target customers`
    ];

    const responses = await Promise.all(queries.map((query) => this.search(query)));
    const sources = this.uniqueSources(responses.flatMap((response) => response.sources));
    const summaries = responses.map((response) => response.summary).filter(Boolean);

    return {
      marketSummary:
        summaries.join(" ") ||
        `${idea} appears to have a reachable market, but live research needs TAVILY_API_KEY for stronger evidence.`,
      painPoints: this.extractBullets(responses, "pain", [
        "Users need faster ways to compare options and make decisions.",
        "Existing tools often require manual setup and do not fit local workflows.",
        "Customers want clearer pricing and better onboarding."
      ]),
      trends: this.extractBullets(responses, "trend", [
        "AI-assisted workflow automation is becoming more common for niche vertical tools.",
        "Buyers prefer focused products that solve one painful job quickly.",
        "Founders can validate demand with lightweight landing pages and interviews."
      ]),
      sources
    };
  }

  async competitorResearch(idea: string) {
    const response = await this.search(`${idea} competitors alternatives pricing`);
    return response;
  }

  private async search(query: string): Promise<{ summary: string; sources: Source[]; snippets: string[] }> {
    const apiKey = this.config.get<string>("TAVILY_API_KEY");
    if (!apiKey) return this.fallbackSearch(query);

    try {
      const response = await fetch("https://api.tavily.com/search", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          query,
          search_depth: "basic",
          include_answer: "basic",
          max_results: 6
        })
      });

      if (!response.ok) return this.fallbackSearch(query);
      const data = (await response.json()) as TavilyResponse;

      return {
        summary: data.answer ?? "",
        snippets: data.results?.map((result) => result.content ?? "").filter(Boolean) ?? [],
        sources:
          data.results
            ?.filter((result): result is Required<Pick<TavilyResult, "title" | "url">> & TavilyResult =>
              Boolean(result.title && result.url)
            )
            .map((result) => ({
              title: result.title,
              url: result.url,
              sourceType: "Web"
            })) ?? []
      };
    } catch {
      return this.fallbackSearch(query);
    }
  }

  private fallbackSearch(query: string) {
    return {
      summary: `Research placeholder for "${query}". Add TAVILY_API_KEY to enable live market evidence.`,
      snippets: [],
      sources: [
        {
          title: "Tavily Search API",
          url: "https://docs.tavily.com/api-reference/endpoint/search",
          sourceType: "Documentation"
        }
      ]
    };
  }

  private uniqueSources(sources: Source[]) {
    const seen = new Set<string>();
    return sources.filter((source) => {
      if (seen.has(source.url)) return false;
      seen.add(source.url);
      return true;
    });
  }

  private extractBullets(
    responses: Array<{ summary: string; snippets: string[] }>,
    keyword: string,
    fallback: string[]
  ) {
    const text = responses.flatMap((response) => [response.summary, ...response.snippets]).join(" ");
    const sentences = text
      .split(/[.!?]\s+/)
      .map((sentence) => sentence.trim())
      .filter((sentence) => sentence.length > 40 && sentence.toLowerCase().includes(keyword));

    return sentences.slice(0, 4).length ? sentences.slice(0, 4) : fallback;
  }
}

