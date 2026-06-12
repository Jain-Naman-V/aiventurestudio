import { Injectable, InternalServerErrorException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { GoogleGenAI } from "@google/genai";
import { z } from "zod";

@Injectable()
export class AiJsonService {
  private readonly ai: GoogleGenAI;

  constructor(private readonly config: ConfigService) {
    this.ai = new GoogleGenAI({ apiKey: config.get<string>("GEMINI_API_KEY") });
  }

  async completeJson<T>(system: string, user: string, schema: z.Schema<T>): Promise<T> {
    const content = await this.completeWithGemini(system, user).catch(() =>
      this.completeWithOpenRouter(system, user, this.config.get<string>("OPENROUTER_FALLBACK_MODEL") ?? "deepseek/deepseek-chat-v3:free")
    );
    return this.parseJson(content, schema);
  }

  async completeRoutedJson<T>(
    task: "chat" | "intent" | "report",
    system: string,
    user: string,
    schema: z.Schema<T>
  ): Promise<T> {
    const primaryModel =
      task === "report"
        ? this.config.get<string>("OPENROUTER_REPORT_MODEL") ?? "deepseek/deepseek-chat-v3:free"
        : this.config.get<string>("OPENROUTER_CHAT_MODEL") ?? "qwen/qwen3-32b:free";

    const content = await this.completeWithOpenRouter(system, user, primaryModel).catch(() =>
      this.completeWithOpenRouter(
        system,
        user,
        this.config.get<string>("OPENROUTER_FINAL_FALLBACK_MODEL") ?? "mistralai/mistral-small-3.1-24b-instruct:free"
      )
    );
    return this.parseJson(content, schema);
  }

  private parseJson<T>(content: string | undefined, schema: z.Schema<T>) {
    if (!content) throw new InternalServerErrorException("AI returned an empty response");

    try {
      return schema.parse(JSON.parse(this.cleanJson(content)));
    } catch (error) {
      throw new InternalServerErrorException({
        message: "AI response failed schema validation",
        error
      });
    }
  }

  private async completeWithGemini(system: string, user: string) {
    const model = this.config.get<string>("GEMINI_MODEL") ?? "gemini-2.5-flash";
    const response = await this.ai.models.generateContent({
      model,
      contents: `${system}\n\n${user}`,
      config: {
        temperature: 0.2,
        responseMimeType: "application/json"
      }
    });

    return response.text;
  }

  private async completeWithOpenRouter(system: string, user: string, model: string) {
    const apiKey = this.config.get<string>("OPENROUTER_API_KEY");
    if (!apiKey) throw new InternalServerErrorException("OPENROUTER_API_KEY is not configured");

    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "http://localhost:3000",
        "X-Title": "AI Venture Studio"
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: system },
          { role: "user", content: user }
        ]
      })
    });

    if (!response.ok) {
      throw new InternalServerErrorException(`OpenRouter fallback failed with ${response.status}`);
    }

    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };

    return data.choices?.[0]?.message?.content;
  }

  private cleanJson(content: string) {
    return content
      .trim()
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/i, "");
  }
}
