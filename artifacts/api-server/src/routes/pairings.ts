import { Router, type IRouter, type Request, type Response } from "express";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import {
  db,
  pairingSessionsTable,
  textileSwatchesTable,
  type PairingSessionRow,
  type TextileSwatchRow,
} from "@workspace/db";
import {
  DeletePairingSessionParams,
  GeneratePairingSessionBody,
  GetPairingSessionParams,
  ListPairingSessionsQueryParams,
  ListSavedSwatchesQueryParams,
  RedrawPairingSessionBody,
  RedrawPairingSessionParams,
  RedrawSingleSwatchBody,
  RedrawSingleSwatchParams,
  RenderSourceSwatchImageParams,
  RenderSwatchImageParams,
  TogglePinSwatchBody,
  TogglePinSwatchParams,
} from "@workspace/api-zod";
import {
  generateInitialPairings,
  generateRedrawSwatches,
  renderTextileSwatchImage,
} from "../lib/textileAi";
import {
  downloadSwatchImage,
  saveSwatchImageBuffer,
} from "../lib/swatchStorage";
import { ObjectNotFoundError } from "../lib/objectStorage";

const router: IRouter = Router();

const INSPIRATION_PROMPTS = [
  "Buttercup yellow slubbed Belgian linen with delicate ivory ticking stripes",
  "Deep indigo raw selvedge cotton denim with subtle tonal twill",
  "Warm terracotta heavyweight alpaca-wool bouclé with pebbled texture",
  "Sage green brushed organic cotton velvet with botanical jacquard",
  "Oatmeal raw silk noil with fine charcoal windowpane check",
  "Oxblood glazed chintz cotton with vintage floral block print",
];

// Deduplicate concurrent image generation calls for the same ID
const inflightSwatchRenders = new Map<number, Promise<TextileSwatchRow>>();
const inflightSourceRenders = new Map<number, Promise<PairingSessionRow>>();

function serializeSwatch(row: TextileSwatchRow) {
  return {
    id: row.id,
    sessionId: row.sessionId,
    slotIndex: row.slotIndex,
    drawNumber: row.drawNumber,
    relationship: row.relationship as "complementary" | "contrasting",
    title: row.title,
    colorName: row.colorName,
    colorHex: row.colorHex,
    accentHex: row.accentHex ?? null,
    pattern: row.pattern,
    composition: row.composition,
    weightFinish: row.weightFinish,
    pairingNote: row.pairingNote,
    imageStatus: row.imageStatus as "pending" | "ready" | "error",
    imageUrl:
      row.imageStatus === "ready" && row.imageObjectPath
        ? `/api/swatches/${row.id}/image`
        : null,
    pinned: row.pinned,
    createdAt: row.createdAt.toISOString(),
  };
}

function serializeSessionDetail(
  session: PairingSessionRow,
  swatches: TextileSwatchRow[],
) {
  return {
    id: session.id,
    query: session.query,
    mode: session.mode as "both" | "complementary" | "contrasting",
    drawCount: session.drawCount,
    sourceTitle: session.sourceTitle,
    sourceColorName: session.sourceColorName,
    sourceColorHex: session.sourceColorHex,
    sourcePattern: session.sourcePattern,
    sourceComposition: session.sourceComposition,
    sourceImageStatus: session.sourceImageStatus as
      | "pending"
      | "ready"
      | "error",
    sourceImageUrl:
      session.sourceImageStatus === "ready" && session.sourceImageObjectPath
        ? `/api/pairings/${session.id}/source-image`
        : null,
    swatches: swatches
      .sort((a, b) => a.slotIndex - b.slotIndex)
      .map(serializeSwatch),
    createdAt: session.createdAt.toISOString(),
  };
}

// GET /api/studio/stats
router.get("/studio/stats", async (req: Request, res: Response) => {
  try {
    const [sessionAgg] = await db
      .select({
        totalSessions: sql<number>`count(*)::int`,
        totalDraws: sql<number>`coalesce(sum(${pairingSessionsTable.drawCount}), 0)::int`,
      })
      .from(pairingSessionsTable);

    const [swatchAgg] = await db
      .select({
        savedCount: sql<number>`count(*) filter (where ${textileSwatchesTable.pinned} = true)::int`,
        complementaryCount: sql<number>`count(*) filter (where ${textileSwatchesTable.relationship} = 'complementary')::int`,
        contrastingCount: sql<number>`count(*) filter (where ${textileSwatchesTable.relationship} = 'contrasting')::int`,
      })
      .from(textileSwatchesTable);

    res.json({
      totalSessions: sessionAgg?.totalSessions ?? 0,
      totalDraws: sessionAgg?.totalDraws ?? 0,
      savedCount: swatchAgg?.savedCount ?? 0,
      complementaryCount: swatchAgg?.complementaryCount ?? 0,
      contrastingCount: swatchAgg?.contrastingCount ?? 0,
      inspirationPrompts: INSPIRATION_PROMPTS,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to fetch studio stats");
    res.status(500).json({ error: "Failed to load studio stats" });
  }
});

// GET /api/pairings
router.get("/pairings", async (req: Request, res: Response) => {
  try {
    const parsedQuery = ListPairingSessionsQueryParams.safeParse(req.query);
    if (!parsedQuery.success) {
      res.status(400).json({ error: "Invalid query parameters" });
      return;
    }

    const limit = parsedQuery.data.limit ?? 20;
    const sessions = await db
      .select()
      .from(pairingSessionsTable)
      .orderBy(desc(pairingSessionsTable.createdAt))
      .limit(limit);

    if (sessions.length === 0) {
      res.json([]);
      return;
    }

    const allSwatches = await db
      .select()
      .from(textileSwatchesTable)
      .orderBy(asc(textileSwatchesTable.slotIndex));

    const swatchesBySession = new Map<number, TextileSwatchRow[]>();
    for (const sw of allSwatches) {
      const list = swatchesBySession.get(sw.sessionId) ?? [];
      list.push(sw);
      swatchesBySession.set(sw.sessionId, list);
    }

    const summaries = sessions.map((session) => {
      const swList = swatchesBySession.get(session.id) ?? [];
      const activeSwatches = swList.filter((s) => s.active);
      const pinnedCount = swList.filter((s) => s.pinned).length;
      const previewColors = [
        session.sourceColorHex,
        ...activeSwatches.slice(0, 4).map((s) => s.colorHex),
      ];

      return {
        id: session.id,
        query: session.query,
        mode: session.mode as "both" | "complementary" | "contrasting",
        drawCount: session.drawCount,
        sourceTitle: session.sourceTitle,
        sourceColorName: session.sourceColorName,
        sourceColorHex: session.sourceColorHex,
        sourcePattern: session.sourcePattern,
        sourceComposition: session.sourceComposition,
        sourceImageStatus: session.sourceImageStatus as
          | "pending"
          | "ready"
          | "error",
        sourceImageUrl:
          session.sourceImageStatus === "ready" && session.sourceImageObjectPath
            ? `/api/pairings/${session.id}/source-image`
            : null,
        swatchCount: activeSwatches.length,
        pinnedCount,
        previewColors,
        createdAt: session.createdAt.toISOString(),
      };
    });

    res.json(summaries);
  } catch (err) {
    req.log.error({ err }, "Failed to list pairing sessions");
    res.status(500).json({ error: "Failed to list pairing sessions" });
  }
});

// POST /api/pairings/generate
router.post("/pairings/generate", async (req: Request, res: Response) => {
  try {
    const parsed = GeneratePairingSessionBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Please describe a color, pattern, or fabric composition." });
      return;
    }

    const { query, color, pattern, composition } = parsed.data;
    const mode = parsed.data.mode ?? "both";

    const generated = await generateInitialPairings({
      query,
      color,
      pattern,
      composition,
      mode,
    });

    const [createdSession] = await db
      .insert(pairingSessionsTable)
      .values({
        query,
        mode,
        drawCount: 1,
        sourceTitle: generated.source.sourceTitle,
        sourceColorName: generated.source.sourceColorName,
        sourceColorHex: generated.source.sourceColorHex,
        sourcePattern: generated.source.sourcePattern,
        sourceComposition: generated.source.sourceComposition,
        sourceImagePrompt: generated.source.sourceImagePrompt,
        sourceImageStatus: "pending",
      })
      .returning();

    const createdSwatches = await db
      .insert(textileSwatchesTable)
      .values(
        generated.swatches.map((sw, index) => ({
          sessionId: createdSession.id,
          slotIndex: index,
          drawNumber: 1,
          active: true,
          relationship: sw.relationship,
          title: sw.title,
          colorName: sw.colorName,
          colorHex: sw.colorHex,
          accentHex: sw.accentHex ?? null,
          pattern: sw.pattern,
          composition: sw.composition,
          weightFinish: sw.weightFinish,
          pairingNote: sw.pairingNote,
          imagePrompt: sw.imagePrompt,
          imageStatus: "pending",
          pinned: false,
        })),
      )
      .returning();

    res
      .status(201)
      .json(serializeSessionDetail(createdSession, createdSwatches));
  } catch (err) {
    req.log.error({ err }, "Failed to generate pairing session");
    res.status(500).json({ error: "Failed to generate textile pairings" });
  }
});

// GET /api/pairings/:sessionId
router.get("/pairings/:sessionId", async (req: Request, res: Response) => {
  try {
    const parsedParams = GetPairingSessionParams.safeParse(req.params);
    if (!parsedParams.success) {
      res.status(400).json({ error: "Invalid session ID" });
      return;
    }

    const [session] = await db
      .select()
      .from(pairingSessionsTable)
      .where(eq(pairingSessionsTable.id, parsedParams.data.sessionId));

    if (!session) {
      res.status(404).json({ error: "Pairing session not found" });
      return;
    }

    const activeSwatches = await db
      .select()
      .from(textileSwatchesTable)
      .where(
        and(
          eq(textileSwatchesTable.sessionId, session.id),
          eq(textileSwatchesTable.active, true),
        ),
      )
      .orderBy(asc(textileSwatchesTable.slotIndex));

    res.json(serializeSessionDetail(session, activeSwatches));
  } catch (err) {
    req.log.error({ err }, "Failed to get pairing session");
    res.status(500).json({ error: "Failed to load pairing session" });
  }
});

// DELETE /api/pairings/:sessionId
router.delete("/pairings/:sessionId", async (req: Request, res: Response) => {
  try {
    const parsedParams = DeletePairingSessionParams.safeParse(req.params);
    if (!parsedParams.success) {
      res.status(400).json({ error: "Invalid session ID" });
      return;
    }

    const deleted = await db
      .delete(pairingSessionsTable)
      .where(eq(pairingSessionsTable.id, parsedParams.data.sessionId))
      .returning({ id: pairingSessionsTable.id });

    if (deleted.length === 0) {
      res.status(404).json({ error: "Pairing session not found" });
      return;
    }

    res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "Failed to delete pairing session");
    res.status(500).json({ error: "Failed to delete pairing session" });
  }
});

// POST /api/pairings/:sessionId/redraw
router.post(
  "/pairings/:sessionId/redraw",
  async (req: Request, res: Response) => {
    try {
      const parsedParams = RedrawPairingSessionParams.safeParse(req.params);
      if (!parsedParams.success) {
        res.status(400).json({ error: "Invalid session ID" });
        return;
      }

      const parsedBody = RedrawPairingSessionBody.safeParse(req.body ?? {});
      if (!parsedBody.success) {
        res.status(400).json({ error: "Invalid redraw options" });
        return;
      }

      const [session] = await db
        .select()
        .from(pairingSessionsTable)
        .where(eq(pairingSessionsTable.id, parsedParams.data.sessionId));

      if (!session) {
        res.status(404).json({ error: "Pairing session not found" });
        return;
      }

      const nextMode =
        parsedBody.data.mode ??
        (session.mode as "both" | "complementary" | "contrasting");
      const keepPinned = parsedBody.data.keepPinned ?? false;
      const nextDrawCount = session.drawCount + 1;

      const allExisting = await db
        .select()
        .from(textileSwatchesTable)
        .where(eq(textileSwatchesTable.sessionId, session.id));

      const avoidTitles = Array.from(new Set(allExisting.map((s) => s.title)));
      const currentActive = allExisting.filter((s) => s.active);

      const keptSwatches = keepPinned
        ? currentActive.filter((s) => s.pinned)
        : [];
      const keptSlotSet = new Set(keptSwatches.map((s) => s.slotIndex));

      const slotsToGenerate: number[] = [];
      for (let i = 0; i < 4; i++) {
        if (!keptSlotSet.has(i)) slotsToGenerate.push(i);
      }

      const targetRelationships: Array<"complementary" | "contrasting"> =
        slotsToGenerate.map((slot) => {
          if (nextMode === "complementary") return "complementary";
          if (nextMode === "contrasting") return "contrasting";
          return slot < 2 ? "complementary" : "contrasting";
        });

      let newSwatches: TextileSwatchRow[] = [];

      if (slotsToGenerate.length > 0) {
        const referenceSwatches = currentActive
          .filter((s) => !keptSlotSet.has(s.slotIndex))
          .map((s) => ({
            title: s.title,
            colorName: s.colorName,
            colorHex: s.colorHex,
            pattern: s.pattern,
            composition: s.composition,
            weightFinish: s.weightFinish,
          }));

        const specs = await generateRedrawSwatches({
          source: session,
          relationships: targetRelationships,
          avoidTitles,
          drawNumber: nextDrawCount,
          styleMode: parsedBody.data.styleMode,
          targetTexture: parsedBody.data.targetTexture,
          targetFabric: parsedBody.data.targetFabric,
          referenceSwatches,
        });

        // Deactivate slots being replaced
        const deactivateIds = currentActive
          .filter((s) => !keptSlotSet.has(s.slotIndex))
          .map((s) => s.id);

        for (const id of deactivateIds) {
          await db
            .update(textileSwatchesTable)
            .set({ active: false })
            .where(eq(textileSwatchesTable.id, id));
        }

        newSwatches = await db
          .insert(textileSwatchesTable)
          .values(
            specs.map((sw, idx) => ({
              sessionId: session.id,
              slotIndex: slotsToGenerate[idx],
              drawNumber: nextDrawCount,
              active: true,
              relationship: sw.relationship,
              title: sw.title,
              colorName: sw.colorName,
              colorHex: sw.colorHex,
              accentHex: sw.accentHex ?? null,
              pattern: sw.pattern,
              composition: sw.composition,
              weightFinish: sw.weightFinish,
              pairingNote: sw.pairingNote,
              imagePrompt: sw.imagePrompt,
              imageStatus: "pending",
              pinned: false,
            })),
          )
          .returning();
      }

      const [updatedSession] = await db
        .update(pairingSessionsTable)
        .set({
          mode: nextMode,
          drawCount: nextDrawCount,
        })
        .where(eq(pairingSessionsTable.id, session.id))
        .returning();

      res.json(
        serializeSessionDetail(updatedSession, [
          ...keptSwatches,
          ...newSwatches,
        ]),
      );
    } catch (err) {
      req.log.error({ err }, "Failed to redraw pairing session");
      res.status(500).json({ error: "Failed to redraw textile pairings" });
    }
  },
);

// POST /api/pairings/:sessionId/render-source-image
router.post(
  "/pairings/:sessionId/render-source-image",
  async (req: Request, res: Response) => {
    try {
      const parsedParams = RenderSourceSwatchImageParams.safeParse(req.params);
      if (!parsedParams.success) {
        res.status(400).json({ error: "Invalid session ID" });
        return;
      }

      const sessionId = parsedParams.data.sessionId;
      const [session] = await db
        .select()
        .from(pairingSessionsTable)
        .where(eq(pairingSessionsTable.id, sessionId));

      if (!session) {
        res.status(404).json({ error: "Pairing session not found" });
        return;
      }

      let updatedSession = session;

      if (
        session.sourceImageStatus !== "ready" ||
        !session.sourceImageObjectPath
      ) {
        let renderPromise = inflightSourceRenders.get(sessionId);
        if (!renderPromise) {
          renderPromise = (async () => {
            try {
              const buffer = await renderTextileSwatchImage(
                session.sourceImagePrompt,
              );
              const objectPath = await saveSwatchImageBuffer(buffer);
              const [saved] = await db
                .update(pairingSessionsTable)
                .set({
                  sourceImageStatus: "ready",
                  sourceImageObjectPath: objectPath,
                })
                .where(eq(pairingSessionsTable.id, sessionId))
                .returning();
              return saved;
            } catch (error) {
              const [errored] = await db
                .update(pairingSessionsTable)
                .set({ sourceImageStatus: "error" })
                .where(eq(pairingSessionsTable.id, sessionId))
                .returning();
              req.log.error({ err: error, sessionId }, "Source swatch render failed");
              return errored;
            } finally {
              inflightSourceRenders.delete(sessionId);
            }
          })();
          inflightSourceRenders.set(sessionId, renderPromise);
        }
        updatedSession = await renderPromise;
      }

      const activeSwatches = await db
        .select()
        .from(textileSwatchesTable)
        .where(
          and(
            eq(textileSwatchesTable.sessionId, sessionId),
            eq(textileSwatchesTable.active, true),
          ),
        )
        .orderBy(asc(textileSwatchesTable.slotIndex));

      res.json(serializeSessionDetail(updatedSession, activeSwatches));
    } catch (err) {
      req.log.error({ err }, "Failed to render source swatch image");
      res.status(500).json({ error: "Failed to render source swatch image" });
    }
  },
);

// GET /api/pairings/:sessionId/source-image
router.get(
  "/pairings/:sessionId/source-image",
  async (req: Request, res: Response) => {
    try {
      const parsedParams = GetPairingSessionParams.safeParse(req.params);
      if (!parsedParams.success) {
        res.status(400).json({ error: "Invalid session ID" });
        return;
      }

      const [session] = await db
        .select()
        .from(pairingSessionsTable)
        .where(eq(pairingSessionsTable.id, parsedParams.data.sessionId));

      if (!session || !session.sourceImageObjectPath) {
        res.status(404).json({ error: "Source swatch image not found" });
        return;
      }

      const response = await downloadSwatchImage(session.sourceImageObjectPath);
      res.status(response.status);
      response.headers.forEach((value, key) => res.setHeader(key, value));

      const buf = Buffer.from(await response.arrayBuffer());
      res.end(buf);
    } catch (err) {
      if (err instanceof ObjectNotFoundError) {
        res.status(404).json({ error: "Image not found in storage" });
        return;
      }
      req.log.error({ err }, "Failed to serve source swatch image");
      res.status(500).json({ error: "Failed to serve image" });
    }
  },
);

// POST /api/pairings/:sessionId/swatches/:swatchId/redraw
router.post(
  "/pairings/:sessionId/swatches/:swatchId/redraw",
  async (req: Request, res: Response) => {
    try {
      const parsedParams = RedrawSingleSwatchParams.safeParse(req.params);
      if (!parsedParams.success) {
        res.status(400).json({ error: "Invalid session or swatch ID" });
        return;
      }

      const parsedBody = RedrawSingleSwatchBody.safeParse(req.body ?? {});
      if (!parsedBody.success) {
        res.status(400).json({ error: "Invalid redraw payload" });
        return;
      }

      const { sessionId, swatchId } = parsedParams.data;

      const [session] = await db
        .select()
        .from(pairingSessionsTable)
        .where(eq(pairingSessionsTable.id, sessionId));

      if (!session) {
        res.status(404).json({ error: "Pairing session not found" });
        return;
      }

      const [existingSwatch] = await db
        .select()
        .from(textileSwatchesTable)
        .where(
          and(
            eq(textileSwatchesTable.id, swatchId),
            eq(textileSwatchesTable.sessionId, sessionId),
          ),
        );

      if (!existingSwatch) {
        res.status(404).json({ error: "Swatch not found" });
        return;
      }

      const allExisting = await db
        .select({ title: textileSwatchesTable.title })
        .from(textileSwatchesTable)
        .where(eq(textileSwatchesTable.sessionId, sessionId));

      const avoidTitles = Array.from(new Set(allExisting.map((s) => s.title)));
      const targetRel: "complementary" | "contrasting" =
        parsedBody.data.relationship ??
        (existingSwatch.relationship as "complementary" | "contrasting");

      const nextDrawNumber = session.drawCount + 1;

      const [spec] = await generateRedrawSwatches({
        source: session,
        relationships: [targetRel],
        avoidTitles,
        drawNumber: nextDrawNumber,
        styleMode: parsedBody.data.styleMode,
        targetTexture: parsedBody.data.targetTexture,
        targetFabric: parsedBody.data.targetFabric,
        referenceSwatches: [
          {
            title: existingSwatch.title,
            colorName: existingSwatch.colorName,
            colorHex: existingSwatch.colorHex,
            pattern: existingSwatch.pattern,
            composition: existingSwatch.composition,
            weightFinish: existingSwatch.weightFinish,
          },
        ],
      });

      await db
        .update(textileSwatchesTable)
        .set({ active: false })
        .where(eq(textileSwatchesTable.id, existingSwatch.id));

      await db
        .update(pairingSessionsTable)
        .set({ drawCount: nextDrawNumber })
        .where(eq(pairingSessionsTable.id, session.id));

      const [newSwatch] = await db
        .insert(textileSwatchesTable)
        .values({
          sessionId: session.id,
          slotIndex: existingSwatch.slotIndex,
          drawNumber: nextDrawNumber,
          active: true,
          relationship: spec.relationship,
          title: spec.title,
          colorName: spec.colorName,
          colorHex: spec.colorHex,
          accentHex: spec.accentHex ?? null,
          pattern: spec.pattern,
          composition: spec.composition,
          weightFinish: spec.weightFinish,
          pairingNote: spec.pairingNote,
          imagePrompt: spec.imagePrompt,
          imageStatus: "pending",
          pinned: false,
        })
        .returning();

      res.json(serializeSwatch(newSwatch));
    } catch (err) {
      req.log.error({ err }, "Failed to redraw single swatch");
      res.status(500).json({ error: "Failed to redraw swatch" });
    }
  },
);

// GET /api/swatches/saved
router.get("/swatches/saved", async (req: Request, res: Response) => {
  try {
    const parsedQuery = ListSavedSwatchesQueryParams.safeParse(req.query);
    if (!parsedQuery.success) {
      res.status(400).json({ error: "Invalid filter parameter" });
      return;
    }

    const relFilter = parsedQuery.data.relationship ?? "all";
    const whereClause =
      relFilter === "all"
        ? eq(textileSwatchesTable.pinned, true)
        : and(
            eq(textileSwatchesTable.pinned, true),
            eq(textileSwatchesTable.relationship, relFilter),
          );

    const rows = await db
      .select({
        swatch: textileSwatchesTable,
        sessionQuery: pairingSessionsTable.query,
        sourceTitle: pairingSessionsTable.sourceTitle,
        sourceColorHex: pairingSessionsTable.sourceColorHex,
      })
      .from(textileSwatchesTable)
      .innerJoin(
        pairingSessionsTable,
        eq(textileSwatchesTable.sessionId, pairingSessionsTable.id),
      )
      .where(whereClause)
      .orderBy(desc(textileSwatchesTable.createdAt));

    res.json(
      rows.map((r) => ({
        swatch: serializeSwatch(r.swatch),
        sessionQuery: r.sessionQuery,
        sourceTitle: r.sourceTitle,
        sourceColorHex: r.sourceColorHex,
      })),
    );
  } catch (err) {
    req.log.error({ err }, "Failed to list saved swatches");
    res.status(500).json({ error: "Failed to load saved swatches" });
  }
});

// POST /api/swatches/:swatchId/render-image
router.post(
  "/swatches/:swatchId/render-image",
  async (req: Request, res: Response) => {
    try {
      const parsedParams = RenderSwatchImageParams.safeParse(req.params);
      if (!parsedParams.success) {
        res.status(400).json({ error: "Invalid swatch ID" });
        return;
      }

      const swatchId = parsedParams.data.swatchId;
      const [swatch] = await db
        .select()
        .from(textileSwatchesTable)
        .where(eq(textileSwatchesTable.id, swatchId));

      if (!swatch) {
        res.status(404).json({ error: "Swatch not found" });
        return;
      }

      if (swatch.imageStatus === "ready" && swatch.imageObjectPath) {
        res.json(serializeSwatch(swatch));
        return;
      }

      let renderPromise = inflightSwatchRenders.get(swatchId);
      if (!renderPromise) {
        renderPromise = (async () => {
          try {
            const buffer = await renderTextileSwatchImage(swatch.imagePrompt);
            const objectPath = await saveSwatchImageBuffer(buffer);
            const [saved] = await db
              .update(textileSwatchesTable)
              .set({
                imageStatus: "ready",
                imageObjectPath: objectPath,
              })
              .where(eq(textileSwatchesTable.id, swatchId))
              .returning();
            return saved;
          } catch (error) {
            const [errored] = await db
              .update(textileSwatchesTable)
              .set({ imageStatus: "error" })
              .where(eq(textileSwatchesTable.id, swatchId))
              .returning();
            req.log.error({ err: error, swatchId }, "Swatch image render failed");
            return errored;
          } finally {
            inflightSwatchRenders.delete(swatchId);
          }
        })();
        inflightSwatchRenders.set(swatchId, renderPromise);
      }

      const updated = await renderPromise;
      res.json(serializeSwatch(updated));
    } catch (err) {
      req.log.error({ err }, "Failed to render swatch image");
      res.status(500).json({ error: "Failed to render swatch image" });
    }
  },
);

// GET /api/swatches/:swatchId/image
router.get("/swatches/:swatchId/image", async (req: Request, res: Response) => {
  try {
    const parsedParams = RenderSwatchImageParams.safeParse(req.params);
    if (!parsedParams.success) {
      res.status(400).json({ error: "Invalid swatch ID" });
      return;
    }

    const [swatch] = await db
      .select()
      .from(textileSwatchesTable)
      .where(eq(textileSwatchesTable.id, parsedParams.data.swatchId));

    if (!swatch || !swatch.imageObjectPath) {
      res.status(404).json({ error: "Swatch image not found" });
      return;
    }

    const response = await downloadSwatchImage(swatch.imageObjectPath);
    res.status(response.status);
    response.headers.forEach((value, key) => res.setHeader(key, value));

    const buf = Buffer.from(await response.arrayBuffer());
    res.end(buf);
  } catch (err) {
    if (err instanceof ObjectNotFoundError) {
      res.status(404).json({ error: "Image not found in storage" });
      return;
    }
    req.log.error({ err }, "Failed to serve swatch image");
    res.status(500).json({ error: "Failed to serve swatch image" });
  }
});

// PATCH /api/swatches/:swatchId/pin
router.patch("/swatches/:swatchId/pin", async (req: Request, res: Response) => {
  try {
    const parsedParams = TogglePinSwatchParams.safeParse(req.params);
    if (!parsedParams.success) {
      res.status(400).json({ error: "Invalid swatch ID" });
      return;
    }

    const parsedBody = TogglePinSwatchBody.safeParse(req.body);
    if (!parsedBody.success) {
      res.status(400).json({ error: "Invalid pin payload" });
      return;
    }

    const [updated] = await db
      .update(textileSwatchesTable)
      .set({ pinned: parsedBody.data.pinned })
      .where(eq(textileSwatchesTable.id, parsedParams.data.swatchId))
      .returning();

    if (!updated) {
      res.status(404).json({ error: "Swatch not found" });
      return;
    }

    res.json(serializeSwatch(updated));
  } catch (err) {
    req.log.error({ err }, "Failed to toggle swatch pin");
    res.status(500).json({ error: "Failed to update swatch pin" });
  }
});

export default router;
