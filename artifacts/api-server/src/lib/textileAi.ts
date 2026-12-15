import { openai } from "@workspace/integrations-openai-ai-server";
import { generateImageBuffer } from "@workspace/integrations-openai-ai-server/image";
import { z } from "zod/v4";

const hexRegex = /^#[0-9A-Fa-f]{6}$/;

function sanitizeHex(val: string | null | undefined, fallback: string): string {
  if (!val) return fallback;
  const trimmed = val.trim();
  if (hexRegex.test(trimmed)) return trimmed.toUpperCase();
  if (/^[0-9A-Fa-f]{6}$/.test(trimmed)) return `#${trimmed.toUpperCase()}`;
  return fallback;
}

const sourceSpecSchema = z.object({
  sourceTitle: z.string().min(1),
  sourceColorName: z.string().min(1),
  sourceColorHex: z.string().min(1),
  sourcePattern: z.string().min(1),
  sourceComposition: z.string().min(1),
  sourceImagePrompt: z.string().min(1),
});

const swatchSpecSchema = z.object({
  relationship: z.enum(["complementary", "contrasting"]),
  title: z.string().min(1),
  colorName: z.string().min(1),
  colorHex: z.string().min(1),
  accentHex: z.string().nullable().optional(),
  pattern: z.string().min(1),
  composition: z.string().min(1),
  weightFinish: z.string().min(1),
  pairingNote: z.string().min(1),
  imagePrompt: z.string().min(1),
});

const initialGenerationSchema = z.object({
  source: sourceSpecSchema,
  swatches: z.array(swatchSpecSchema).min(1),
});

const redrawGenerationSchema = z.object({
  swatches: z.array(swatchSpecSchema).min(1),
});

export type SourceFabricSpec = z.infer<typeof sourceSpecSchema>;
export type SwatchSpec = z.infer<typeof swatchSpecSchema>;

const MACRO_PHOTO_INSTRUCTIONS = `For every imagePrompt, write a vivid, specific studio photography prompt for a top-down macro photograph of a single physical textile fabric swatch filling the entire square frame edge-to-edge. Describe exact yarn thickness, weave structure (e.g. twill, plain slub, jacquard, bouclé loops, satin sheen, raw selvedge, waffle knit), exact dye colors, pattern scale and repeat, subtle natural micro-folds or crisp flat-lay texture, and soft natural studio daylight. NEVER include text, labels, watermarks, hands, scissors, borders, frames, or room backgrounds -- ONLY the full-bleed fabric texture.`;

export async function generateInitialPairings(params: {
  query: string;
  color?: string;
  pattern?: string;
  composition?: string;
  mode: "both" | "complementary" | "contrasting";
}): Promise<{ source: SourceFabricSpec; swatches: SwatchSpec[] }> {
  const relationshipPlan =
    params.mode === "complementary"
      ? "Generate exactly 4 swatches, ALL with relationship: 'complementary'."
      : params.mode === "contrasting"
        ? "Generate exactly 4 swatches, ALL with relationship: 'contrasting'."
        : "Generate exactly 4 swatches: 2 with relationship: 'complementary' and 2 with relationship: 'contrasting'.";

  const structuredHints = [
    params.color ? `Explicit color preference: ${params.color}` : null,
    params.pattern ? `Explicit pattern preference: ${params.pattern}` : null,
    params.composition ? `Explicit fabric composition: ${params.composition}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  const systemPrompt = `You are a master textile director and colorist at an editorial fabric house.
Given a user's description of a fabric they are interested in, you:
1. Distill their input into a rich, structured source fabric specification (inferring tasteful, realistic defaults for any unmentioned aspect like weave or composition).
2. Curate 4 distinct, museum-grade textile pairings -- either complementary (harmonious color temperature, echoing undertones, balanced pattern scale, sympathetic drape) or contrasting (bold color opposition, tension between matte/sheen or coarse/fine weave, striking pattern scale contrast).

${relationshipPlan}

${MACRO_PHOTO_INSTRUCTIONS}

Return strict JSON matching this shape:
{
  "source": {
    "sourceTitle": "Short evocative fabric name (2-5 words)",
    "sourceColorName": "Rich color name",
    "sourceColorHex": "#RRGGBB",
    "sourcePattern": "Pattern or weave description",
    "sourceComposition": "Fiber percentages (e.g. 100% Belgian Linen)",
    "sourceImagePrompt": "Full-bleed macro textile photograph prompt"
  },
  "swatches": [
    {
      "relationship": "complementary" | "contrasting",
      "title": "Short evocative fabric name (2-5 words)",
      "colorName": "Rich color name",
      "colorHex": "#RRGGBB",
      "accentHex": "#RRGGBB or null",
      "pattern": "Specific pattern or weave",
      "composition": "Realistic fiber percentages",
      "weightFinish": "Weight and tactile finish (e.g. Heavyweight brushed twill)",
      "pairingNote": "1-2 concise sentences explaining why this color, pattern, and fiber composition pairs so well.",
      "imagePrompt": "Full-bleed macro textile photograph prompt"
    }
  ]
}`;

  const userPrompt = `User fabric description: ${params.query}${structuredHints ? `\n${structuredHints}` : ""}`;

  const completion = await openai.chat.completions.create({
    model: "gpt-6.1-sol",
    max_completion_tokens: 8192,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
  });

  const raw = completion.choices[0]?.message?.content;
  if (!raw) {
    throw new Error("OpenAI returned an empty response for textile pairings");
  }

  const parsed = initialGenerationSchema.parse(JSON.parse(raw));

  const source: SourceFabricSpec = {
    ...parsed.source,
    sourceColorHex: sanitizeHex(parsed.source.sourceColorHex, "#D9A441"),
  };

  const swatches: SwatchSpec[] = parsed.swatches.slice(0, 4).map((s, idx) => {
    const forcedRel: "complementary" | "contrasting" =
      params.mode === "complementary"
        ? "complementary"
        : params.mode === "contrasting"
          ? "contrasting"
          : idx < 2
            ? "complementary"
            : "contrasting";
    return {
      ...s,
      relationship: s.relationship === forcedRel ? s.relationship : forcedRel,
      colorHex: sanitizeHex(s.colorHex, "#6B705C"),
      accentHex: s.accentHex ? sanitizeHex(s.accentHex, "#E8DFD1") : null,
    };
  });

  return { source, swatches };
}

export async function generateRedrawSwatches(params: {
  source: {
    query: string;
    sourceTitle: string;
    sourceColorName: string;
    sourceColorHex: string;
    sourcePattern: string;
    sourceComposition: string;
  };
  relationships: Array<"complementary" | "contrasting">;
  avoidTitles: string[];
  drawNumber: number;
  styleMode?: "new" | "similar";
  targetTexture?: string;
  targetFabric?: string;
  referenceSwatches?: Array<{
    title: string;
    colorName: string;
    colorHex: string;
    pattern: string;
    composition: string;
    weightFinish: string;
  }>;
}): Promise<SwatchSpec[]> {
  const count = params.relationships.length;
  const relList = params.relationships
    .map((r, i) => `Slot ${i + 1}: "${r}"`)
    .join(", ");

  const isSimilar = params.styleMode === "similar";

  const avoidBlock =
    params.avoidTitles.length > 0
      ? isSimilar
        ? `Avoid repeating these exact titles verbatim: ${params.avoidTitles.join("; ")}. Keep the same color family and aesthetic style, but translate it into a noticeably different texture/weave or fiber composition.`
        : `DO NOT repeat or closely imitate any of these previously drawn fabrics: ${params.avoidTitles.join("; ")}. Explore genuinely different dye families, pattern types, and fiber blends!`
      : "";

  const variationDirectives = [
    isSimilar
      ? "SIMILAR-STYLE VARIATION MODE: Keep the overall color mood, palette temperature, and styling direction closely related to the reference swatch(es) and source fabric, while translating the look into a fresh tactile texture/weave and/or fiber composition."
      : null,
    params.targetTexture
      ? `REQUIRED TEXTURE / WEAVE DIRECTION: Every generated swatch MUST prominently feature "${params.targetTexture}" texture/weave.`
      : null,
    params.targetFabric
      ? `REQUIRED FABRIC / FIBER DIRECTION: Every generated swatch MUST be primarily crafted from "${params.targetFabric}" (realistic fiber percentages centered on ${params.targetFabric}).`
      : null,
  ]
    .filter(Boolean)
    .join("\n");

  const referenceBlock =
    isSimilar && params.referenceSwatches && params.referenceSwatches.length > 0
      ? `\nReference swatch(es) whose color mood and style you should closely preserve while changing the texture/fabric:\n${params.referenceSwatches
          .map(
            (r, idx) =>
              `${idx + 1}. "${r.title}" — ${r.colorName} (${r.colorHex}), pattern: ${r.pattern}, fiber: ${r.composition}, hand: ${r.weightFinish}`,
          )
          .join("\n")}`
      : "";

  const systemPrompt = `You are a master textile director curating Draw #${params.drawNumber} -- ${isSimilar ? "a similar-style texture/fabric variation" : "a fresh, unexpected set of fabric pairings"} for a designer's source textile.
Generate exactly ${count} new textile swatch${count === 1 ? "" : "es"} matching these exact relationships in order: ${relList}.
${avoidBlock}
${variationDirectives}

${MACRO_PHOTO_INSTRUCTIONS}

Return strict JSON:
{
  "swatches": [
    {
      "relationship": "complementary" | "contrasting",
      "title": "Short evocative fabric name (2-5 words)",
      "colorName": "Rich color name",
      "colorHex": "#RRGGBB",
      "accentHex": "#RRGGBB or null",
      "pattern": "Specific pattern or weave",
      "composition": "Realistic fiber percentages",
      "weightFinish": "Weight and tactile finish",
      "pairingNote": "1-2 concise sentences explaining why this color, pattern, and fiber composition pairs so well.",
      "imagePrompt": "Full-bleed macro textile photograph prompt"
    }
  ]
}`;

  const userPrompt = `Source fabric:
- Original description: ${params.source.query}
- Title: ${params.source.sourceTitle}
- Color: ${params.source.sourceColorName} (${params.source.sourceColorHex})
- Pattern: ${params.source.sourcePattern}
- Composition: ${params.source.sourceComposition}${referenceBlock}`;

  const completion = await openai.chat.completions.create({
    model: "gpt-6.1-sol",
    max_completion_tokens: 8192,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
  });

  const raw = completion.choices[0]?.message?.content;
  if (!raw) {
    throw new Error("OpenAI returned an empty response for redraw swatches");
  }

  const parsed = redrawGenerationSchema.parse(JSON.parse(raw));

  return params.relationships.map((expectedRel, idx) => {
    const item = parsed.swatches[idx] ?? parsed.swatches[0];
    return {
      ...item,
      relationship: expectedRel,
      colorHex: sanitizeHex(item.colorHex, "#5E6472"),
      accentHex: item.accentHex ? sanitizeHex(item.accentHex, "#EDE6D6") : null,
    };
  });
}

export async function renderTextileSwatchImage(
  imagePrompt: string,
): Promise<Buffer> {
  const fullPrompt = `Full-bleed top-down studio macro photograph of a physical textile fabric swatch, filling 100% of the frame edge to edge with crisp visible weave, yarn fibers, and authentic fabric texture. Soft diffused natural atelier daylight. No text, no labels, no borders, no props, no hands. Fabric details: ${imagePrompt}`;
  return generateImageBuffer(fullPrompt, "1024x1024");
}
