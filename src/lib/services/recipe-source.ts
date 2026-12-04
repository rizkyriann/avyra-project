import { createHash } from "node:crypto";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { Agent, buildConnector, fetch } from "undici";
import * as cheerio from "cheerio";

import { RECIPE_IMPORT_CONFIG } from "@/lib/config/recipe-import-config";
import { recipeImportPreviewRequestSchema, type RecipeImportPreviewRequest } from "@/lib/schemas/recipe-import";
import { RecipeImportError } from "@/lib/services/recipe-import-errors";

export interface ExtractedSourceIngredient {
  sourceIndex: number;
  sourceText: string;
}

export interface ExtractedRecipeSource {
  inputType: "TEXT" | "URL";
  sourceTextForAi: string;
  sourceTitle: string | null;
  sourceInstructions: string | null;
  sourceServingsText: string | null;
  ingredients: ExtractedSourceIngredient[];
  sourceSiteName: string | null;
  sourceUrl: string | null;
  sourceFetchedAt: Date | null;
}

export interface CanonicalSourceFields {
  sourceUrl: string | null;
  sourceTitle: string;
  sourceInstructions: string;
  sourceServingsText: string | null;
  ingredients: readonly ExtractedSourceIngredient[];
  sourceSiteName: string | null;
}

const REDIRECT_STATUS_CODES = new Set([301, 302, 303, 307, 308]);
const RECIPE_TYPE = "recipe";

function cleanText(value: string): string {
  return value
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => line.trim())
    .join("\n")
    .trim();
}

function normalizeForHash(value: string | null): string | null {
  if (value === null) return null;
  return cleanText(value).replace(/[ \t]+/g, " ");
}

export function normalizeSourceUrl(value: string | null | undefined): string | null {
  if (!value) return null;

  const url = new URL(value);
  url.hash = "";
  url.hostname = url.hostname.toLowerCase();
  if ((url.protocol === "http:" && url.port === "80") || (url.protocol === "https:" && url.port === "443")) {
    url.port = "";
  }
  return url.toString();
}

export function canonicalSourceHash(fields: CanonicalSourceFields): string {
  const canonical = {
    sourceUrl: normalizeSourceUrl(fields.sourceUrl),
    sourceTitle: normalizeForHash(fields.sourceTitle),
    sourceInstructions: normalizeForHash(fields.sourceInstructions),
    sourceServingsText: normalizeForHash(fields.sourceServingsText),
    ingredients: fields.ingredients.map((ingredient) => ({
      sourceIndex: ingredient.sourceIndex,
      sourceText: normalizeForHash(ingredient.sourceText),
    })),
    sourceSiteName: normalizeForHash(fields.sourceSiteName),
  };

  return createHash("sha256").update(JSON.stringify(canonical)).digest("hex");
}

function isPrivateIp(address: string): boolean {
  const normalized = address.toLowerCase().split("%")[0];
  const version = isIP(normalized);
  if (version === 4) {
    const octets = normalized.split(".").map(Number);
    const [first, second] = octets;
    return (
      first === 0 ||
      first === 10 ||
      first === 127 ||
      (first === 100 && second >= 64 && second <= 127) ||
      (first === 169 && second === 254) ||
      (first === 172 && second >= 16 && second <= 31) ||
      (first === 192 && second === 0) ||
      (first === 192 && second === 168) ||
      (first === 198 && second >= 18 && second <= 19) ||
      (first === 198 && second === 51) ||
      (first === 203 && second === 0) ||
      first >= 224
    );
  }

  if (version === 6) {
    if (normalized === "::" || normalized === "::1") return true;
    if (normalized.startsWith("::ffff:")) {
      const mapped = normalized.slice("::ffff:".length);
      if (isIP(mapped) === 4) return isPrivateIp(mapped);
    }

    const firstHextet = normalized.split(":").find(Boolean)?.padStart(4, "0") ?? "";
    return (
      firstHextet.startsWith("fc") ||
      firstHextet.startsWith("fd") ||
      firstHextet.startsWith("fe8") ||
      firstHextet.startsWith("fe9") ||
      firstHextet.startsWith("fea") ||
      firstHextet.startsWith("feb") ||
      firstHextet.startsWith("ff") ||
      normalized.startsWith("2001:db8") ||
      normalized.startsWith("2001:0")
    );
  }

  return true;
}

function assertSafeUrl(value: string): URL {
  if (value.length > RECIPE_IMPORT_CONFIG.maxUrlCharacters) {
    throw new RecipeImportError("URL_BLOCKED", "URL terlalu panjang.");
  }

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new RecipeImportError("URL_BLOCKED", "URL tidak valid.");
  }

  if ((url.protocol !== "http:" && url.protocol !== "https:") || url.username || url.password) {
    throw new RecipeImportError("URL_BLOCKED", "URL harus HTTP(S) tanpa credential.");
  }

  const hostname = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (
    hostname === "localhost" ||
    hostname.endsWith(".localhost") ||
    hostname.endsWith(".local") ||
    hostname === "metadata.google.internal" ||
    (isIP(hostname) !== 0 && isPrivateIp(hostname))
  ) {
    throw new RecipeImportError("URL_BLOCKED", "Host URL tidak diizinkan.");
  }

  return url;
}

async function resolvePublicAddress(hostname: string): Promise<string> {
  if (isIP(hostname)) {
    if (isPrivateIp(hostname)) throw new RecipeImportError("URL_BLOCKED", "Alamat IP URL tidak diizinkan.");
    return hostname;
  }

  try {
    const addresses = await lookup(hostname, { all: true, verbatim: true });
    if (addresses.length === 0 || addresses.some((entry) => isPrivateIp(entry.address))) {
      throw new RecipeImportError("URL_BLOCKED", "Host URL mengarah ke alamat yang tidak diizinkan.");
    }
    return addresses[0].address;
  } catch (error) {
    if (error instanceof RecipeImportError) throw error;
    throw new RecipeImportError("URL_BLOCKED", "Host URL tidak dapat divalidasi.");
  }
}

function getRecipeNodes(value: unknown): Record<string, unknown>[] {
  if (Array.isArray(value)) return value.flatMap(getRecipeNodes);
  if (!value || typeof value !== "object") return [];

  const record = value as Record<string, unknown>;
  const type = record["@type"];
  const isRecipe = Array.isArray(type)
    ? type.some((entry) => typeof entry === "string" && entry.toLowerCase() === RECIPE_TYPE)
    : typeof type === "string" && type.toLowerCase() === RECIPE_TYPE;
  const graphNodes = record["@graph"] ? getRecipeNodes(record["@graph"]) : [];
  return isRecipe ? [record, ...graphNodes] : graphNodes;
}

function readInstructions(value: unknown): string | null {
  if (typeof value === "string") return cleanText(value) || null;
  if (!Array.isArray(value)) return null;

  const steps = value
    .map((step) => {
      if (typeof step === "string") return step;
      if (step && typeof step === "object" && typeof (step as Record<string, unknown>).text === "string") {
        return (step as Record<string, string>).text;
      }
      return null;
    })
    .filter((step): step is string => Boolean(step))
    .map(cleanText);
  return steps.length > 0 ? steps.join("\n") : null;
}

function readString(value: unknown): string | null {
  if (typeof value === "string") return cleanText(value) || null;
  if (Array.isArray(value)) {
    const strings = value.filter((entry): entry is string => typeof entry === "string").map(cleanText);
    return strings.length > 0 ? strings.join("\n") : null;
  }
  return null;
}

function sourceFromRecipeNode(node: Record<string, unknown>): Omit<ExtractedRecipeSource, "sourceTextForAi"> | null {
  const title = readString(node.name);
  const instructions = readInstructions(node.recipeInstructions);
  const recipeIngredients = Array.isArray(node.recipeIngredient)
    ? node.recipeIngredient.filter((entry): entry is string => typeof entry === "string").map(cleanText)
    : [];

  if (!title || !instructions || recipeIngredients.length === 0) return null;

  return {
    inputType: "URL",
    sourceTitle: title,
    sourceInstructions: instructions,
    sourceServingsText: readString(node.recipeYield),
    ingredients: recipeIngredients.map((sourceText, sourceIndex) => ({ sourceIndex, sourceText })),
    sourceSiteName: null,
    sourceUrl: null,
    sourceFetchedAt: null,
  };
}

function findRecipeFromJson(value: unknown): Omit<ExtractedRecipeSource, "sourceTextForAi"> | null {
  const node = getRecipeNodes(value)[0];
  return node ? sourceFromRecipeNode(node) : null;
}

function extractJsonLd($: cheerio.CheerioAPI): Omit<ExtractedRecipeSource, "sourceTextForAi"> | null {
  for (const element of $("script[type='application/ld+json']").toArray()) {
    const raw = $(element).text().trim();
    if (!raw) continue;
    try {
      const source = findRecipeFromJson(JSON.parse(raw));
      if (source) return source;
    } catch {
      // Ignore unrelated or malformed JSON-LD blocks and continue safely.
    }
  }
  return null;
}

function extractHtmlFallback($: cheerio.CheerioAPI): Omit<ExtractedRecipeSource, "sourceTextForAi"> | null {
  const title = cleanText($("h1").first().text() || $("meta[property='og:title']").attr("content") || "");
  const ingredients = $("[itemprop='recipeIngredient']")
    .toArray()
    .map((element) => cleanText($(element).text()))
    .filter(Boolean);
  const instructions = $("[itemprop='recipeInstructions']").first().text();
  const fallbackInstructions = cleanText(instructions || $(".recipe-instructions, .recipe-instruction, [class*='instruction']").first().text());

  if (!title || !fallbackInstructions || ingredients.length === 0) return null;

  return {
    inputType: "URL",
    sourceTitle: title,
    sourceInstructions: fallbackInstructions,
    sourceServingsText: null,
    ingredients: ingredients.map((sourceText, sourceIndex) => ({ sourceIndex, sourceText })),
    sourceSiteName: null,
    sourceUrl: null,
    sourceFetchedAt: null,
  };
}

function sourceAiText(source: Omit<ExtractedRecipeSource, "sourceTextForAi">, fallbackText?: string): string {
  if (!source.sourceTitle || !source.sourceInstructions || source.ingredients.length === 0) {
    return fallbackText ?? "";
  }

  return [
    `Judul:\n${source.sourceTitle}`,
    source.sourceServingsText ? `Porsi:\n${source.sourceServingsText}` : null,
    `Bahan:\n${source.ingredients.map((ingredient) => `- ${ingredient.sourceText}`).join("\n")}`,
    `Cara membuat:\n${source.sourceInstructions}`,
  ]
    .filter((section): section is string => Boolean(section))
    .join("\n\n");
}

async function fetchUrl(url: URL, redirectCount = 0): Promise<{ url: URL; contentType: string; text: string }> {
  if (redirectCount > RECIPE_IMPORT_CONFIG.maxRedirects) {
    throw new RecipeImportError("URL_BLOCKED", "Redirect URL terlalu banyak.");
  }
  url = assertSafeUrl(url.toString());

  const hostname = url.hostname.replace(/^\[|\]$/g, "");
  const address = await resolvePublicAddress(hostname);
  const connector = buildConnector({});
  const agent = new Agent({
    connect: (options, callback) =>
      connector(
        {
          ...options,
          hostname: address,
          servername: options.servername ?? hostname,
        },
        callback,
      ),
    connections: 1,
    pipelining: 0,
    headersTimeout: RECIPE_IMPORT_CONFIG.sourceTimeoutMs,
    bodyTimeout: RECIPE_IMPORT_CONFIG.sourceTimeoutMs,
    maxResponseSize: RECIPE_IMPORT_CONFIG.maxResponseBytes,
  });

  try {
    const response = await fetch(url, {
      dispatcher: agent,
      redirect: "manual",
      signal: AbortSignal.timeout(RECIPE_IMPORT_CONFIG.sourceTimeoutMs),
      headers: {
        accept: "text/html, application/xhtml+xml, application/json;q=0.9",
        "accept-encoding": "identity",
        "user-agent": "NutriLogRecipeImporter/1.0",
      },
    });

    if (REDIRECT_STATUS_CODES.has(response.status)) {
      const location = response.headers.get("location");
      if (!location) throw new RecipeImportError("URL_BLOCKED", "Redirect URL tidak valid.");
      return fetchUrl(new URL(location, url), redirectCount + 1);
    }

    if (!response.ok) throw new RecipeImportError("SOURCE_REVIEW_REQUIRED", "Halaman sumber tidak dapat dibaca.");

    const contentType = (response.headers.get("content-type") ?? "").split(";", 1)[0].trim().toLowerCase();
    if (![
      "text/html",
      "application/xhtml+xml",
      "application/json",
      "text/json",
    ].includes(contentType)) {
      throw new RecipeImportError("SOURCE_REVIEW_REQUIRED", "Tipe konten sumber tidak didukung.");
    }
    if (response.headers.get("content-encoding") && response.headers.get("content-encoding") !== "identity") {
      throw new RecipeImportError("SOURCE_REVIEW_REQUIRED", "Encoding konten sumber tidak didukung.");
    }

    const contentLength = Number(response.headers.get("content-length") ?? 0);
    if (contentLength > RECIPE_IMPORT_CONFIG.maxResponseBytes) {
      throw new RecipeImportError("SOURCE_REVIEW_REQUIRED", "Konten sumber terlalu besar.");
    }

    const reader = response.body?.getReader();
    if (!reader) throw new RecipeImportError("SOURCE_REVIEW_REQUIRED", "Konten sumber kosong.");

    const chunks: Uint8Array[] = [];
    let totalBytes = 0;
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      totalBytes += chunk.value.byteLength;
      if (totalBytes > RECIPE_IMPORT_CONFIG.maxResponseBytes) {
        await reader.cancel();
        throw new RecipeImportError("SOURCE_REVIEW_REQUIRED", "Konten sumber terlalu besar.");
      }
      chunks.push(chunk.value);
    }

    const body = new Uint8Array(totalBytes);
    let offset = 0;
    for (const chunk of chunks) {
      body.set(chunk, offset);
      offset += chunk.byteLength;
    }

    return { url, contentType, text: new TextDecoder().decode(body) };
  } catch (error) {
    if (error instanceof RecipeImportError) throw error;
    if (error instanceof DOMException && error.name === "TimeoutError") {
      throw new RecipeImportError("SOURCE_REVIEW_REQUIRED", "Pengambilan sumber melebihi batas waktu.");
    }
    throw new RecipeImportError("SOURCE_REVIEW_REQUIRED", "Sumber resep tidak dapat diekstrak.");
  } finally {
    await agent.close();
  }
}

export async function extractRecipeSource(input: RecipeImportPreviewRequest): Promise<ExtractedRecipeSource> {
  const parsed = recipeImportPreviewRequestSchema.parse(input);

  if (parsed.inputType === "TEXT") {
    const text = cleanText(parsed.text);
    const attributionUrl = parsed.attributionUrl ? normalizeSourceUrl(parsed.attributionUrl) : null;
    return {
      inputType: "TEXT",
      sourceTextForAi: text,
      sourceTitle: null,
      sourceInstructions: null,
      sourceServingsText: null,
      ingredients: [],
      sourceSiteName: attributionUrl ? new URL(attributionUrl).hostname : null,
      sourceUrl: attributionUrl,
      sourceFetchedAt: null,
    };
  }

  const initialUrl = assertSafeUrl(parsed.sourceUrl);
  const fetched = await fetchUrl(initialUrl);
  const fetchedAt = new Date();
  let structured: Omit<ExtractedRecipeSource, "sourceTextForAi"> | null = null;

  if (fetched.contentType === "application/json" || fetched.contentType === "text/json") {
    try {
      structured = findRecipeFromJson(JSON.parse(fetched.text));
    } catch {
      structured = null;
    }
  } else {
    const $ = cheerio.load(fetched.text);
    structured = extractJsonLd($) ?? extractHtmlFallback($);
  }

  if (!structured) {
    throw new RecipeImportError("SOURCE_REVIEW_REQUIRED", "Judul, bahan, dan instruksi resep tidak dapat diekstrak dengan akurat.");
  }

  const sourceUrl = normalizeSourceUrl(fetched.url.toString());
  const sourceTextForAi = sourceAiText(structured);
  if (sourceTextForAi.length > RECIPE_IMPORT_CONFIG.maxSourceCharacters) {
    throw new RecipeImportError("SOURCE_REVIEW_REQUIRED", "Sumber resep melebihi batas pemrosesan.");
  }

  const source = {
    ...structured,
    sourceTextForAi,
    sourceSiteName: fetched.url.hostname,
    sourceUrl,
    sourceFetchedAt: fetchedAt,
  } satisfies ExtractedRecipeSource;
  return source;
}
