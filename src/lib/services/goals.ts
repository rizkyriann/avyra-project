// lib/services/goals.ts
import { getAppDateOnly, getLatestValidBirthDate } from "@/lib/utils/date";

/**
 * Goals service — PRD Section 14 & 10:
 * Auto-suggest nutrition goals berdasarkan profile data (BMR/TDEE).
 * User masih bisa edit angka sebelum save.
 */

export interface SuggestedGoal {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  objective: "LOSE" | "MAINTAIN" | "GAIN";
}

export class GoalCalculationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GoalCalculationError";
  }
}

/**
 * Calculate BMR (Basal Metabolic Rate) menggunakan Mifflin-St Jeor formula.
 * BMR = kalori yang dibutuhkan tubuh saat istirahat untuk fungsi dasar.
 *
 * @param gender - "MALE" | "FEMALE" | "UNSPECIFIED"
 * @param weightKg - berat badan (kg)
 * @param heightCm - tinggi badan (cm)
 * @param ageYears - umur (tahun)
 * @returns BMR dalam kcal/hari
 */
export function calculateBMR(
  gender: string,
  weightKg: number,
  heightCm: number,
  ageYears: number,
): number {
  if (weightKg <= 0 || heightCm <= 0 || ageYears <= 0) {
    throw new GoalCalculationError("Weight, height, dan age harus lebih dari 0");
  }

  const bmrBase = 10 * weightKg + 6.25 * heightCm - 5 * ageYears;

  if (gender === "MALE") {
    return Math.round((bmrBase + 5) * 10) / 10;
  } else if (gender === "FEMALE") {
    return Math.round((bmrBase - 161) * 10) / 10;
  } else {
    // UNSPECIFIED — gunakan rata-rata
    return Math.round(((bmrBase + 5 + bmrBase - 161) / 2) * 10) / 10;
  }
}

/**
 * Calculate TDEE (Total Daily Energy Expenditure) berdasarkan BMR & activity level.
 * TDEE = kalori yang dibutuhkan per hari termasuk aktivitas.
 *
 * @param bmr - Basal Metabolic Rate (dari calculateBMR)
 * @param activityLevel - "LIGHT" | "MODERATE" | "ACTIVE" | "VERY_ACTIVE"
 * @returns TDEE dalam kcal/hari
 */
export function calculateTDEE(bmr: number, activityLevel: string): number {
  let multiplier = 1.55; // default MODERATE

  switch (activityLevel) {
    case "LIGHT":
      multiplier = 1.375; // little exercise
      break;
    case "MODERATE":
      multiplier = 1.55; // moderate exercise 3-5 days/week
      break;
    case "ACTIVE":
      multiplier = 1.725; // vigorous exercise 6-7 days/week
      break;
    case "VERY_ACTIVE":
      multiplier = 1.9; // very intense exercise
      break;
  }

  return Math.round(bmr * multiplier * 10) / 10;
}

/**
 * Calculate macro distribution berdasarkan TDEE & objective.
 * Distribution: Protein 30%, Carbs 40%, Fat 30% (standard balance).
 * Adjustment untuk objective (LOSE/MAINTAIN/GAIN).
 *
 * @param tdee - Total Daily Energy Expenditure
 * @param objective - "LOSE" | "MAINTAIN" | "GAIN"
 * @returns Suggested macro targets
 */
export function calculateMacros(
  tdee: number,
  objective: "LOSE" | "MAINTAIN" | "GAIN",
): SuggestedGoal {
  let adjustedCalories = tdee;

  if (objective === "LOSE") {
    adjustedCalories = tdee - 500; // ~0.5 kg/week deficit
  } else if (objective === "GAIN") {
    adjustedCalories = tdee + 300; // ~0.3 kg/week surplus
  }
  // MAINTAIN = no adjustment

  // Macro distribution: 30% protein, 40% carbs, 30% fat
  const proteinGrams = Math.round((adjustedCalories * 0.3) / 4); // 4 kcal/g
  const carbsGrams = Math.round((adjustedCalories * 0.4) / 4); // 4 kcal/g
  const fatGrams = Math.round((adjustedCalories * 0.3) / 9); // 9 kcal/g

  return {
    calories: Math.round(adjustedCalories),
    protein: proteinGrams,
    carbs: carbsGrams,
    fat: fatGrams,
    objective,
  };
}

/**
 * Calculate umur dari tanggal lahir
 */
function calculateAge(birthDate: Date): number {
  const [todayYear, todayMonth, todayDay] = getAppDateOnly().split("-").map(Number);
  const [birthYear, birthMonth, birthDay] = getAppDateOnly(birthDate).split("-").map(Number);
  let age = todayYear - birthYear;
  const monthDiff = todayMonth - birthMonth;
  if (monthDiff < 0 || (monthDiff === 0 && todayDay < birthDay)) {
    age--;
  }
  return age;
}

/**
 * Auto-suggest nutrition goal berdasarkan profile data.
 * User dapat edit sebelum save.
 *
 * Requirement data: gender, birthDate, heightCm, weightKg, activityLevel
 * Kalau ada yang missing → throw error dengan detail
 */
export function suggestGoal(
  profile: {
    gender?: string;
    birthDate?: Date | null;
    heightCm?: number | null;
    weightKg?: number | null;
    activityLevel?: string;
  },
  objective: "LOSE" | "MAINTAIN" | "GAIN",
): SuggestedGoal {
  // Validasi required fields
  const missing: string[] = [];

  if (!profile.gender || profile.gender === "UNSPECIFIED") {
    missing.push("gender");
  }
  if (!profile.birthDate) {
    missing.push("birthDate");
  }
  if (!profile.heightCm || profile.heightCm <= 0) {
    missing.push("heightCm");
  }
  if (!profile.weightKg || profile.weightKg <= 0) {
    missing.push("weightKg");
  }
  if (!profile.activityLevel) {
    missing.push("activityLevel");
  }

  if (missing.length > 0) {
    throw new Error(
      `Tidak bisa suggest goal — data incomplete: ${missing.join(", ")}. Update profile dulu.`,
    );
  }

  if (getAppDateOnly(profile.birthDate!) > getLatestValidBirthDate()) {
    throw new GoalCalculationError("Usia minimal 1 tahun");
  }

  // Calculate BMR, TDEE, macros
  const age = calculateAge(profile.birthDate!);
  const bmr = calculateBMR(profile.gender!, profile.weightKg!, profile.heightCm!, age);
  const tdee = calculateTDEE(bmr, profile.activityLevel!);
  const macros = calculateMacros(tdee, objective);

  return macros;
}
