import {
  recipeNutritionProviderOutputSchema,
  recipeProviderOutputSchema,
  type RecipeNutritionProviderOutput,
  type RecipeProviderOutput,
} from "@/lib/schemas/recipe-import";

export type RecipeProviderErrorCode =
  | "CONFIGURATION"
  | "TIMEOUT"
  | "RATE_LIMITED"
  | "INVALID_OUTPUT"
  | "UNAVAILABLE";

export class RecipeProviderError extends Error {
  readonly code: RecipeProviderErrorCode;

  constructor(code: RecipeProviderErrorCode, message: string) {
    super(message);
    this.name = "RecipeProviderError";
    this.code = code;
  }
}

export interface RecipeProviderInput {
  sourceText: string;
  sourceUrl: string | null;
}

export interface RecipeProvider {
  extract(input: RecipeProviderInput): Promise<RecipeProviderOutput>;
}

export interface RecipeNutritionProvider {
  extract(input: RecipeProviderInput): Promise<RecipeNutritionProviderOutput>;
}

export class FakeRecipeProvider implements RecipeProvider {
  constructor(private readonly output: RecipeProviderOutput) {}

  async extract(): Promise<RecipeProviderOutput> {
    return recipeProviderOutputSchema.parse(this.output);
  }
}

export class FakeRecipeNutritionProvider implements RecipeNutritionProvider {
  constructor(private readonly output: RecipeNutritionProviderOutput) {}

  async extract(input: RecipeProviderInput): Promise<RecipeNutritionProviderOutput> {
    void input;
    return recipeNutritionProviderOutputSchema.parse(this.output);
  }
}
