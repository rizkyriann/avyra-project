export const RECIPE_IMPORT_ERROR_CODES = [
  "INVALID_INPUT",
  "URL_BLOCKED",
  "SOURCE_REVIEW_REQUIRED",
  "AI_CONFIGURATION",
  "AI_INVALID_OUTPUT",
  "AI_TIMEOUT",
  "AI_RATE_LIMITED",
  "IMPORT_UNAVAILABLE",
] as const;

export type RecipeImportErrorCode = (typeof RECIPE_IMPORT_ERROR_CODES)[number];

export class RecipeImportError extends Error {
  readonly code: RecipeImportErrorCode;
  readonly details: { field: string; issue: string }[];

  constructor(
    code: RecipeImportErrorCode,
    message: string,
    details: { field: string; issue: string }[] = [],
  ) {
    super(message);
    this.name = "RecipeImportError";
    this.code = code;
    this.details = details;
  }
}
