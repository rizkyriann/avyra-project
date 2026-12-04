import { z } from "zod";

export const goalsFormSchema = z.object({
  calories: z
    .union([z.number(), z.string()])
    .transform((v) => (typeof v === "string" ? parseFloat(v) : v))
    .refine((v) => v > 0, "Calorie goal must be positive"),
  protein: z
    .union([z.number(), z.string()])
    .transform((v) => (typeof v === "string" ? parseFloat(v) : v))
    .refine((v) => v > 0, "Protein goal must be positive"),
  carbs: z
    .union([z.number(), z.string()])
    .transform((v) => (typeof v === "string" ? parseFloat(v) : v))
    .refine((v) => v > 0, "Carbs goal must be positive"),
  fat: z
    .union([z.number(), z.string()])
    .transform((v) => (typeof v === "string" ? parseFloat(v) : v))
    .refine((v) => v > 0, "Fat goal must be positive"),
  objective: z.enum(["LOSE", "MAINTAIN", "GAIN"]),
});

export type GoalsFormValues = z.infer<typeof goalsFormSchema>;

export interface Profile {
  id: string;
  name: string;
  birthDate: Date | null;
  heightCm: number | null;
  weightKg: number | null;
  activityLevel: string;
}

export interface NutritionGoal {
  id: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  objective: GoalsFormValues["objective"];
  effectiveFrom: Date;
  effectiveTo: Date | null;
}

export interface GoalsPageProps {
  profileId: string;
  profile: Profile;
  currentGoal: NutritionGoal | null;
}