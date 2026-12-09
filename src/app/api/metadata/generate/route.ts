import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

interface GenerateRequest {
  fileName: string;
  mimeType: string;
  imageBase64?: string;
  platform: string;
  mode: "metadata" | "prompt";
  config: {
    minTitleLength: number;
    maxTitleLength: number;
    descriptionLength: number;
    keywordsCount: number;
    contentType: string;
    customPrompt: string;
  };
  apiKeys: {
    geminiKey?: string;
    openRouterKey?: string;
    openRouterModel?: string;
  };
}

function buildSystemInstruction(body: GenerateRequest): string {
  const { platform, mode, config } = body;
  const contentTypeHint =
    config.contentType && config.contentType !== "None (Auto)"
      ? `Asset Type: ${config.contentType}.`
      : "Detect the asset type automatically (Photo, Illustration, Vector, 3D Render, or Video).";

  const customNote = config.customPrompt?.trim()
    ? `\nAdditional User Instructions (MUST FOLLOW): ${config.customPrompt.trim()}`
    : "";

  if (mode === "prompt") {
    return `You are an expert AI visual prompt engineer for Midjourney, Flux, Sora, and Runway.
Analyze the provided visual asset (or filename context if non-raster) and reverse-engineer a rich, production-grade AI generation prompt.
${contentTypeHint}
Return ONLY valid JSON with this exact schema:
{
  "prompt": "Detailed descriptive prompt covering subject, composition, lighting, color palette, lens/camera, and artistic style.",
  "negativePrompt": "Comma-separated elements to avoid (e.g. blurry, watermark, distorted, low quality).",
  "styleTags": ["tag1", "tag2", "tag3", "tag4", "tag5"]
}${customNote}`;
  }

  return `You are a world-class microstock SEO strategist specializing in ${platform} (Adobe Stock, Shutterstock, Freepik, Vecteezy, Pond5, iStock, etc.).
Analyze the provided asset (image/video frame/vector/document) and generate high-converting commercial microstock metadata.
${contentTypeHint}

STRICT RULES:
1. Title: Must be clear, commercial, descriptive, no brand names/trademarks, and strictly between ${config.minTitleLength} and ${config.maxTitleLength} characters.
2. Description: Engaging, SEO-rich sentence around ${config.descriptionLength} characters (within +/- 25 chars).
3. Keywords: Provide EXACTLY ${config.keywordsCount} relevant, single-word or short two-word commercial microstock keywords ordered from most relevant to least relevant, with NO duplicates and NO trademarked brand names.
4. Category: Provide the single best matching standard stock category (e.g. Business, Technology, Nature, Lifestyle, Abstract, People, Food, Architecture, Graphic Resources, Backgrounds).

Return ONLY valid JSON with this exact schema:
{
  "title": "string",
  "description": "string",
  "keywords": ["keyword1", "keyword2", "..."],
  "category": "string"
}${customNote}`;
}

function cleanJsonResponse(raw: string): any {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const jsonStr = fenced ? fenced[1].trim() : trimmed;
  return JSON.parse(jsonStr);
}

async function callGemini(
  apiKey: string,
  systemInstruction: string,
  userPrompt: string,
  imageBase64?: string,
  mimeType?: string
) {
  const parts: any[] = [{ text: `${systemInstruction}\n\n${userPrompt}` }];

  if (imageBase64 && mimeType && mimeType.startsWith("image/")) {
    parts.push({
      inlineData: {
        mimeType,
        data: imageBase64,
      },
    });
  }

  const models = ["gemini-2.5-flash", "gemini-2.0-flash"];
  let lastError = "Gemini API request failed";

  for (const model of models) {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts }],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.5,
          },
        }),
      }
    );

    if (res.ok) {
      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (text) return cleanJsonResponse(text);
    } else {
      const errData = await res.json().catch(() => ({}));
      lastError = errData?.error?.message || `Gemini ${model} error (${res.status})`;
    }
  }

  throw new Error(lastError);
}

async function callOpenRouter(
  apiKey: string,
  model: string,
  systemInstruction: string,
  userPrompt: string,
  imageBase64?: string,
  mimeType?: string
) {
  const content: any[] = [{ type: "text", text: userPrompt }];
  if (imageBase64 && mimeType && mimeType.startsWith("image/")) {
    content.push({
      type: "image_url",
      image_url: {
        url: `data:${mimeType};base64,${imageBase64}`,
      },
    });
  }

  const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
      "HTTP-Referer": "https://compxorbit.com",
      "X-Title": "CompX Orbit Metadata Generator",
    },
    body: JSON.stringify({
      model: model || "google/gemini-2.0-flash-001",
      messages: [
        { role: "system", content: systemInstruction },
        { role: "user", content },
      ],
      response_format: { type: "json_object" },
      temperature: 0.5,
    }),
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData?.error?.message || `OpenRouter error (${res.status})`);
  }

  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content;
  if (!text) throw new Error("Empty response from OpenRouter");
  return cleanJsonResponse(text);
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as GenerateRequest;
    const { fileName, mimeType, imageBase64, platform, mode, config, apiKeys } = body;

    if (!fileName) {
      return NextResponse.json({ error: "Missing fileName" }, { status: 400 });
    }

    const geminiKey = apiKeys?.geminiKey?.trim();
    const openRouterKey = apiKeys?.openRouterKey?.trim();

    if (!geminiKey && !openRouterKey) {
      return NextResponse.json(
        { error: "Please add a Gemini API key or OpenRouter API key first." },
        { status: 400 }
      );
    }

    const systemInstruction = buildSystemInstruction(body);
    const userPrompt = imageBase64
      ? `Target Platform: ${platform}. Original File Name: "${fileName}". Analyze the attached visual and generate the JSON response.`
      : `Target Platform: ${platform}. Original File Name: "${fileName}" (MIME: ${mimeType || "unknown"}). No raster preview was attached, so infer rich commercial stock ${mode === "prompt" ? "AI prompt" : "metadata"} from the file name and type. Return JSON only.`;

    let result: any = null;
    let providerUsed = "";
    let firstError: string | null = null;

    if (geminiKey) {
      try {
        result = await callGemini(
          geminiKey,
          systemInstruction,
          userPrompt,
          imageBase64,
          mimeType
        );
        providerUsed = "Gemini";
      } catch (err: any) {
        firstError = err?.message || "Gemini failed";
      }
    }

    if (!result && openRouterKey) {
      try {
        result = await callOpenRouter(
          openRouterKey,
          apiKeys?.openRouterModel || "google/gemini-2.0-flash-001",
          systemInstruction,
          userPrompt,
          imageBase64,
          mimeType
        );
        providerUsed = "OpenRouter";
      } catch (err: any) {
        const orErr = err?.message || "OpenRouter failed";
        throw new Error(firstError ? `${firstError} | ${orErr}` : orErr);
      }
    }

    if (!result) {
      throw new Error(firstError || "Failed to generate metadata");
    }

    if (mode === "metadata") {
      const keywords: string[] = Array.isArray(result.keywords)
        ? result.keywords
            .map((k: any) => String(k).trim().toLowerCase())
            .filter(Boolean)
            .slice(0, config.keywordsCount || 49)
        : [];

      return NextResponse.json({
        ok: true,
        provider: providerUsed,
        data: {
          title: String(result.title || "").trim(),
          description: String(result.description || "").trim(),
          keywords,
          category: String(result.category || "General").trim(),
        },
      });
    }

    return NextResponse.json({
      ok: true,
      provider: providerUsed,
      data: {
        prompt: String(result.prompt || "").trim(),
        negativePrompt: String(result.negativePrompt || "").trim(),
        styleTags: Array.isArray(result.styleTags)
          ? result.styleTags.map((t: any) => String(t).trim()).filter(Boolean)
          : [],
      },
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to generate metadata" },
      { status: 500 }
    );
  }
}
