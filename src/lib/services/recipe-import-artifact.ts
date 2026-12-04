import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { Redis } from "@upstash/redis";

import { RECIPE_IMPORT_CONFIG } from "@/lib/config/recipe-import-config";
import {
  recipeImportArtifactSchema,
  recipeImportArtifactV2Schema,
  type RecipeImportArtifact,
  type RecipeImportArtifactV2,
} from "@/lib/schemas/recipe-import";
import { RecipeImportError } from "@/lib/services/recipe-import-errors";

interface ArtifactEnvelope {
  payload: RecipeImportArtifact;
  signature: string;
}

interface ArtifactEnvelopeV2 {
  payload: RecipeImportArtifactV2;
  signature: string;
}

const ARTIFACT_PREFIX = "recipe-import:artifact:";
const ARTIFACT_V2_PREFIX = "recipe-import:v2:artifact:";
const CLAIM_PREFIX = "recipe-import:claim:";
const CLAIM_V2_PREFIX = "recipe-import:v2:claim:";

let redis: Redis | null | undefined;

function getRedis(): Redis {
  if (redis === null) {
    throw new RecipeImportError("IMPORT_UNAVAILABLE", "Preview storage belum dikonfigurasi.");
  }
  if (redis) return redis;

  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) {
    redis = null;
    throw new RecipeImportError("IMPORT_UNAVAILABLE", "Preview storage belum dikonfigurasi.");
  }

  redis = new Redis({ url, token, readYourWrites: true });
  return redis;
}

function getSigningSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new RecipeImportError("IMPORT_UNAVAILABLE", "Preview signing secret belum dikonfigurasi.");
  return secret;
}

function serializePayload(payload: RecipeImportArtifact): string {
  return JSON.stringify(payload);
}

function signPayload(payload: RecipeImportArtifact): string {
  return createHmac("sha256", getSigningSecret()).update(serializePayload(payload)).digest("hex");
}

function signPayloadV2(payload: RecipeImportArtifactV2): string {
  return createHmac("sha256", getSigningSecret()).update(JSON.stringify(payload)).digest("hex");
}

function verifyEnvelope(envelope: unknown): RecipeImportArtifact {
  if (!envelope || typeof envelope !== "object") {
    throw new RecipeImportError("SOURCE_REVIEW_REQUIRED", "Preview artifact tidak valid atau sudah kedaluwarsa.");
  }

  const candidate = envelope as Partial<ArtifactEnvelopeV2>;
  const payload = recipeImportArtifactSchema.safeParse(candidate.payload);
  if (!payload.success || typeof candidate.signature !== "string") {
    throw new RecipeImportError("SOURCE_REVIEW_REQUIRED", "Preview artifact tidak valid atau sudah kedaluwarsa.");
  }

  const expected = signPayload(payload.data);
  const actualBuffer = Buffer.from(candidate.signature, "hex");
  const expectedBuffer = Buffer.from(expected, "hex");
  if (actualBuffer.length !== expectedBuffer.length || !timingSafeEqual(actualBuffer, expectedBuffer)) {
    throw new RecipeImportError("SOURCE_REVIEW_REQUIRED", "Preview artifact tidak valid atau sudah kedaluwarsa.");
  }
  return payload.data;
}

function artifactKey(previewId: string): string {
  return `${ARTIFACT_PREFIX}${previewId}`;
}

function artifactV2Key(previewId: string): string {
  return `${ARTIFACT_V2_PREFIX}${previewId}`;
}

function claimKey(previewId: string): string {
  return `${CLAIM_PREFIX}${previewId}`;
}

function claimV2Key(previewId: string): string {
  return `${CLAIM_V2_PREFIX}${previewId}`;
}

function remainingTtl(expiresAt: string): number {
  return Math.max(1, Math.ceil((new Date(expiresAt).getTime() - Date.now()) / 1000));
}

function verifyEnvelopeV2(envelope: unknown): RecipeImportArtifactV2 {
  if (!envelope || typeof envelope !== "object") {
    throw new RecipeImportError("SOURCE_REVIEW_REQUIRED", "Preview artifact tidak valid atau sudah kedaluwarsa.");
  }

  const candidate = envelope as Partial<ArtifactEnvelope>;
  const payload = recipeImportArtifactV2Schema.safeParse(candidate.payload);
  if (!payload.success || typeof candidate.signature !== "string") {
    throw new RecipeImportError("SOURCE_REVIEW_REQUIRED", "Preview artifact tidak valid atau sudah kedaluwarsa.");
  }

  const expected = signPayloadV2(payload.data);
  const actualBuffer = Buffer.from(candidate.signature, "hex");
  const expectedBuffer = Buffer.from(expected, "hex");
  if (actualBuffer.length !== expectedBuffer.length || !timingSafeEqual(actualBuffer, expectedBuffer)) {
    throw new RecipeImportError("SOURCE_REVIEW_REQUIRED", "Preview artifact tidak valid atau sudah kedaluwarsa.");
  }
  return payload.data;
}

export async function saveRecipeImportArtifact(artifact: RecipeImportArtifact): Promise<void> {
  const parsed = recipeImportArtifactSchema.parse(artifact);
  const envelope: ArtifactEnvelope = {
    payload: parsed,
    signature: signPayload(parsed),
  };

  try {
    const result = await getRedis().set(artifactKey(parsed.previewId), envelope, {
      ex: Math.min(RECIPE_IMPORT_CONFIG.artifactTtlSeconds, remainingTtl(parsed.expiresAt)),
      nx: true,
    });
    if (result !== "OK") throw new RecipeImportError("IMPORT_UNAVAILABLE", "Preview artifact tidak dapat disimpan.");
  } catch (error) {
    if (error instanceof RecipeImportError) throw error;
    throw new RecipeImportError("IMPORT_UNAVAILABLE", "Preview storage sedang tidak tersedia.");
  }
}

export async function saveRecipeImportArtifactV2(artifact: RecipeImportArtifactV2): Promise<void> {
  const parsed = recipeImportArtifactV2Schema.parse(artifact);
  const envelope: ArtifactEnvelopeV2 = {
    payload: parsed,
    signature: signPayloadV2(parsed),
  };

  try {
    const result = await getRedis().set(artifactV2Key(parsed.previewId), envelope, {
      ex: Math.min(RECIPE_IMPORT_CONFIG.artifactTtlSeconds, remainingTtl(parsed.expiresAt)),
      nx: true,
    });
    if (result !== "OK") throw new RecipeImportError("IMPORT_UNAVAILABLE", "Preview artifact tidak dapat disimpan.");
  } catch (error) {
    if (error instanceof RecipeImportError) throw error;
    throw new RecipeImportError("IMPORT_UNAVAILABLE", "Preview storage sedang tidak tersedia.");
  }
}

export async function loadRecipeImportArtifact(
  previewId: string,
  adminId: string,
): Promise<RecipeImportArtifact> {
  let raw: unknown;
  try {
    raw = await getRedis().get<ArtifactEnvelope>(artifactKey(previewId));
  } catch {
    throw new RecipeImportError("IMPORT_UNAVAILABLE", "Preview storage sedang tidak tersedia.");
  }

  const artifact = verifyEnvelope(raw);
  if (artifact.adminId !== adminId || artifact.previewId !== previewId) {
    throw new RecipeImportError("SOURCE_REVIEW_REQUIRED", "Preview artifact tidak tersedia untuk admin ini.");
  }
  if (new Date(artifact.expiresAt).getTime() <= Date.now()) {
    throw new RecipeImportError("SOURCE_REVIEW_REQUIRED", "Preview artifact sudah kedaluwarsa.");
  }
  return artifact;
}

export async function loadRecipeImportArtifactV2(
  previewId: string,
  adminId: string,
): Promise<RecipeImportArtifactV2> {
  let raw: unknown;
  try {
    raw = await getRedis().get<ArtifactEnvelopeV2>(artifactV2Key(previewId));
  } catch {
    throw new RecipeImportError("IMPORT_UNAVAILABLE", "Preview storage sedang tidak tersedia.");
  }

  const artifact = verifyEnvelopeV2(raw);
  if (artifact.adminId !== adminId || artifact.previewId !== previewId) {
    throw new RecipeImportError("SOURCE_REVIEW_REQUIRED", "Preview artifact tidak tersedia untuk admin ini.");
  }
  if (new Date(artifact.expiresAt).getTime() <= Date.now()) {
    throw new RecipeImportError("SOURCE_REVIEW_REQUIRED", "Preview artifact sudah kedaluwarsa.");
  }
  return artifact;
}

export async function replaceRecipeImportArtifact(
  artifact: RecipeImportArtifact,
  adminId: string,
): Promise<RecipeImportArtifact> {
  if (artifact.adminId !== adminId) {
    throw new RecipeImportError("SOURCE_REVIEW_REQUIRED", "Preview artifact tidak tersedia untuk admin ini.");
  }
  const parsed = recipeImportArtifactSchema.parse(artifact);
  const envelope: ArtifactEnvelope = { payload: parsed, signature: signPayload(parsed) };

  try {
    await getRedis().set(artifactKey(parsed.previewId), envelope, {
      ex: Math.min(RECIPE_IMPORT_CONFIG.artifactTtlSeconds, remainingTtl(parsed.expiresAt)),
    });
  } catch {
    throw new RecipeImportError("IMPORT_UNAVAILABLE", "Preview storage sedang tidak tersedia.");
  }
  return parsed;
}

export async function consumeRecipeImportArtifact(
  previewId: string,
  adminId: string,
): Promise<RecipeImportArtifact> {
  const script = getRedis().createScript<string>(`
    local raw = redis.call('GET', KEYS[1])
    if not raw then return cjson.encode({ status = 'MISSING' }) end
    local envelope = cjson.decode(raw)
    if not envelope.payload or envelope.payload.adminId ~= ARGV[1] then
      return cjson.encode({ status = 'FORBIDDEN' })
    end
    redis.call('DEL', KEYS[1])
    return cjson.encode({ status = 'OK', envelope = envelope })
  `);

  let result: string;
  try {
    result = await script.eval([artifactKey(previewId)], [adminId]);
  } catch {
    throw new RecipeImportError("IMPORT_UNAVAILABLE", "Preview storage sedang tidak tersedia.");
  }

  let parsedResult: { status: string; envelope?: ArtifactEnvelope };
  try {
    parsedResult = JSON.parse(result) as { status: string; envelope?: ArtifactEnvelope };
  } catch {
    throw new RecipeImportError("IMPORT_UNAVAILABLE", "Preview storage mengembalikan data tidak valid.");
  }
  if (parsedResult.status !== "OK" || !parsedResult.envelope) {
    throw new RecipeImportError("SOURCE_REVIEW_REQUIRED", "Preview artifact tidak tersedia atau sudah digunakan.");
  }

  const artifact = verifyEnvelope(parsedResult.envelope);
  if (new Date(artifact.expiresAt).getTime() <= Date.now()) {
    throw new RecipeImportError("SOURCE_REVIEW_REQUIRED", "Preview artifact sudah kedaluwarsa.");
  }
  return artifact;
}

export async function claimRecipeImportArtifact(
  previewId: string,
  adminId: string,
  artifactVersion: number,
): Promise<string> {
  const leaseToken = randomUUID();
  const claim = JSON.stringify({ adminId, artifactVersion, leaseToken });

  try {
    const result = await getRedis().set(claimKey(previewId), claim, { ex: 45, nx: true });
    if (result !== "OK") {
      throw new RecipeImportError("SOURCE_REVIEW_REQUIRED", "Publish preview sedang diproses.");
    }
    return leaseToken;
  } catch (error) {
    if (error instanceof RecipeImportError) throw error;
    throw new RecipeImportError("IMPORT_UNAVAILABLE", "Preview storage sedang tidak tersedia.");
  }
}

export async function releaseRecipeImportClaim(previewId: string, leaseToken: string): Promise<void> {
  const script = getRedis().createScript<number>(`
    local raw = redis.call('GET', KEYS[1])
    if raw and cjson.decode(raw).leaseToken == ARGV[1] then
      return redis.call('DEL', KEYS[1])
    end
    return 0
  `);

  try {
    await script.eval([claimKey(previewId)], [leaseToken]);
  } catch {
    // An expired claim is safe to leave behind; never mask the publish result.
  }
}

export async function claimRecipeImportArtifactV2(
  previewId: string,
  adminId: string,
  artifactVersion: number,
): Promise<string> {
  const leaseToken = randomUUID();
  const claim = JSON.stringify({ adminId, artifactVersion, leaseToken });

  try {
    const result = await getRedis().set(claimV2Key(previewId), claim, { ex: 45, nx: true });
    if (result !== "OK") {
      throw new RecipeImportError("SOURCE_REVIEW_REQUIRED", "Publish preview sedang diproses.");
    }
    return leaseToken;
  } catch (error) {
    if (error instanceof RecipeImportError) throw error;
    throw new RecipeImportError("IMPORT_UNAVAILABLE", "Preview storage sedang tidak tersedia.");
  }
}

export async function releaseRecipeImportClaimV2(previewId: string, leaseToken: string): Promise<void> {
  try {
    const script = getRedis().createScript<number>(`
      local raw = redis.call('GET', KEYS[1])
      if raw and cjson.decode(raw).leaseToken == ARGV[1] then
        return redis.call('DEL', KEYS[1])
      end
      return 0
    `);
    await script.eval([claimV2Key(previewId)], [leaseToken]);
  } catch {
    // An expired claim is safe to leave behind; never mask the publish result.
  }
}

export async function consumeRecipeImportArtifactV2(
  previewId: string,
  adminId: string,
): Promise<RecipeImportArtifactV2> {
  let result: string;
  try {
    const script = getRedis().createScript<string>(`
      local raw = redis.call('GET', KEYS[1])
      if not raw then return cjson.encode({ status = 'MISSING' }) end
      local envelope = cjson.decode(raw)
      if not envelope.payload or envelope.payload.adminId ~= ARGV[1] then
        return cjson.encode({ status = 'FORBIDDEN' })
      end
      redis.call('DEL', KEYS[1])
      return cjson.encode({ status = 'OK', envelope = envelope })
    `);
    result = await script.eval([artifactV2Key(previewId)], [adminId]);
  } catch {
    throw new RecipeImportError("IMPORT_UNAVAILABLE", "Preview storage sedang tidak tersedia.");
  }

  let parsedResult: { status: string; envelope?: ArtifactEnvelopeV2 };
  try {
    parsedResult = JSON.parse(result) as { status: string; envelope?: ArtifactEnvelopeV2 };
  } catch {
    throw new RecipeImportError("IMPORT_UNAVAILABLE", "Preview storage mengembalikan data tidak valid.");
  }
  if (parsedResult.status !== "OK" || !parsedResult.envelope) {
    throw new RecipeImportError("SOURCE_REVIEW_REQUIRED", "Preview artifact tidak tersedia atau sudah digunakan.");
  }

  const artifact = verifyEnvelopeV2(parsedResult.envelope);
  if (new Date(artifact.expiresAt).getTime() <= Date.now()) {
    throw new RecipeImportError("SOURCE_REVIEW_REQUIRED", "Preview artifact sudah kedaluwarsa.");
  }
  return artifact;
}
