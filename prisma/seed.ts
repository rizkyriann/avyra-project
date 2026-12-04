// prisma/seed.ts
import { prisma } from "@/lib/db/prisma";

// ── Kategori (PRD Section 11 & task 1.2.5 — minimal 5) ─────────────
const CATEGORIES = [
  "Makanan Pokok",
  "Lauk Hewani",
  "Lauk Nabati",
  "Sayuran",
  "Buah",
  "Minuman & Camilan",
] as const;

type CategoryName = (typeof CATEGORIES)[number];

// ── Data Food (makanan Indonesia sehari-hari, nutrisi realistis) ───
// Sumber acuan umum: data komposisi pangan Indonesia (TKPI) & label
// kemasan umum. Nilai dibulatkan untuk keterbacaan seed data, BUKAN
// data medis presisi tinggi — cukup untuk keperluan dev/demo.
interface SeedFood {
  name: string;
  category: CategoryName;
  servingType: string;
  servingWeight: number; // gram
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  sugar: number;
  sodium: number; // mg
  description?: string;
}

const FOODS: SeedFood[] = [
  // ── Makanan Pokok ──────────────────────────────────────────────
  {
    name: "Nasi Putih",
    category: "Makanan Pokok",
    servingType: "gram",
    servingWeight: 100,
    calories: 130,
    protein: 2.7,
    carbs: 28,
    fat: 0.3,
    fiber: 0.4,
    sugar: 0.1,
    sodium: 1,
    description: "Nasi putih matang, tanpa tambahan apa pun.",
  },
  {
    name: "Nasi Merah",
    category: "Makanan Pokok",
    servingType: "gram",
    servingWeight: 100,
    calories: 111,
    protein: 2.6,
    carbs: 23,
    fat: 0.9,
    fiber: 1.8,
    sugar: 0.2,
    sodium: 5,
  },
  {
    name: "Mie Instan Goreng",
    category: "Makanan Pokok",
    servingType: "bungkus",
    servingWeight: 85,
    calories: 380,
    protein: 8,
    carbs: 55,
    fat: 14,
    fiber: 2,
    sugar: 3,
    sodium: 1200,
    description: "1 bungkus mie instan goreng, termasuk bumbu.",
  },
  {
    name: "Roti Tawar",
    category: "Makanan Pokok",
    servingType: "lembar",
    servingWeight: 25,
    calories: 66,
    protein: 2.3,
    carbs: 12.5,
    fat: 0.8,
    fiber: 0.6,
    sugar: 1.2,
    sodium: 130,
  },
  {
    name: "Kentang Rebus",
    category: "Makanan Pokok",
    servingType: "gram",
    servingWeight: 100,
    calories: 87,
    protein: 1.9,
    carbs: 20,
    fat: 0.1,
    fiber: 1.8,
    sugar: 0.9,
    sodium: 6,
  },
  {
    name: "Singkong Rebus",
    category: "Makanan Pokok",
    servingType: "gram",
    servingWeight: 100,
    calories: 160,
    protein: 1.4,
    carbs: 38,
    fat: 0.3,
    fiber: 1.8,
    sugar: 1.7,
    sodium: 14,
  },

  // ── Lauk Hewani ────────────────────────────────────────────────
  {
    name: "Ayam Goreng",
    category: "Lauk Hewani",
    servingType: "potong",
    servingWeight: 100,
    calories: 260,
    protein: 27,
    carbs: 6,
    fat: 15,
    fiber: 0.3,
    sugar: 0,
    sodium: 400,
    description: "1 potong dada ayam goreng tepung.",
  },
  {
    name: "Telur Ayam Rebus",
    category: "Lauk Hewani",
    servingType: "butir",
    servingWeight: 50,
    calories: 78,
    protein: 6.3,
    carbs: 0.6,
    fat: 5.3,
    fiber: 0,
    sugar: 0.6,
    sodium: 62,
  },
  {
    name: "Ikan Lele Goreng",
    category: "Lauk Hewani",
    servingType: "gram",
    servingWeight: 100,
    calories: 230,
    protein: 18,
    carbs: 5,
    fat: 15,
    fiber: 0,
    sugar: 0,
    sodium: 300,
  },
  {
    name: "Rendang Daging Sapi",
    category: "Lauk Hewani",
    servingType: "gram",
    servingWeight: 100,
    calories: 195,
    protein: 20,
    carbs: 5,
    fat: 11,
    fiber: 1,
    sugar: 1,
    sodium: 350,
  },
  {
    name: "Ikan Nila Bakar",
    category: "Lauk Hewani",
    servingType: "gram",
    servingWeight: 100,
    calories: 128,
    protein: 26,
    carbs: 0,
    fat: 2.7,
    fiber: 0,
    sugar: 0,
    sodium: 70,
  },
  {
    name: "Bakso Sapi",
    category: "Lauk Hewani",
    servingType: "butir",
    servingWeight: 20,
    calories: 36,
    protein: 2.4,
    carbs: 1.6,
    fat: 2.2,
    fiber: 0.1,
    sugar: 0.2,
    sodium: 100,
    description: "Nilai per 1 butir bakso ukuran sedang (~20g).",
  },
  {
    name: "Sate Ayam",
    category: "Lauk Hewani",
    servingType: "tusuk",
    servingWeight: 20,
    calories: 50,
    protein: 4,
    carbs: 2,
    fat: 3,
    fiber: 0.2,
    sugar: 0.8,
    sodium: 90,
    description: "Nilai per 1 tusuk sate ayam dengan bumbu kacang.",
  },
  {
    name: "Udang Goreng Tepung",
    category: "Lauk Hewani",
    servingType: "gram",
    servingWeight: 100,
    calories: 242,
    protein: 15,
    carbs: 20,
    fat: 12,
    fiber: 1,
    sugar: 1,
    sodium: 400,
  },

  // ── Lauk Nabati ────────────────────────────────────────────────
  {
    name: "Tempe Goreng",
    category: "Lauk Nabati",
    servingType: "gram",
    servingWeight: 100,
    calories: 195,
    protein: 15,
    carbs: 12,
    fat: 11,
    fiber: 6,
    sugar: 2,
    sodium: 8,
  },
  {
    name: "Tahu Goreng",
    category: "Lauk Nabati",
    servingType: "gram",
    servingWeight: 100,
    calories: 150,
    protein: 12,
    carbs: 4,
    fat: 10,
    fiber: 1,
    sugar: 1,
    sodium: 10,
  },
  {
    name: "Tempe Bacem",
    category: "Lauk Nabati",
    servingType: "potong",
    servingWeight: 50,
    calories: 90,
    protein: 7,
    carbs: 7.5,
    fat: 4,
    fiber: 2.5,
    sugar: 3,
    sodium: 125,
  },
  {
    name: "Kacang Panjang Tumis",
    category: "Lauk Nabati",
    servingType: "gram",
    servingWeight: 100,
    calories: 60,
    protein: 3,
    carbs: 9,
    fat: 2,
    fiber: 3,
    sugar: 3,
    sodium: 5,
  },
  {
    name: "Perkedel Tahu",
    category: "Lauk Nabati",
    servingType: "buah",
    servingWeight: 50,
    calories: 90,
    protein: 5,
    carbs: 7,
    fat: 5,
    fiber: 1,
    sugar: 1,
    sodium: 150,
  },

  // ── Sayuran ────────────────────────────────────────────────────
  {
    name: "Bayam Rebus",
    category: "Sayuran",
    servingType: "gram",
    servingWeight: 100,
    calories: 23,
    protein: 2.9,
    carbs: 3.6,
    fat: 0.4,
    fiber: 2.2,
    sugar: 0.4,
    sodium: 24,
  },
  {
    name: "Kangkung Tumis",
    category: "Sayuran",
    servingType: "gram",
    servingWeight: 100,
    calories: 45,
    protein: 2.6,
    carbs: 4,
    fat: 2.5,
    fiber: 2,
    sugar: 1,
    sodium: 200,
  },
  {
    name: "Wortel Rebus",
    category: "Sayuran",
    servingType: "gram",
    servingWeight: 100,
    calories: 35,
    protein: 0.8,
    carbs: 8,
    fat: 0.2,
    fiber: 2.8,
    sugar: 3.4,
    sodium: 58,
  },
  {
    name: "Sayur Asem",
    category: "Sayuran",
    servingType: "mangkuk",
    servingWeight: 250,
    calories: 90,
    protein: 3,
    carbs: 15,
    fat: 2,
    fiber: 4,
    sugar: 6,
    sodium: 400,
  },
  {
    name: "Capcay",
    category: "Sayuran",
    servingType: "porsi",
    servingWeight: 200,
    calories: 110,
    protein: 5,
    carbs: 12,
    fat: 5,
    fiber: 3,
    sugar: 4,
    sodium: 350,
  },
  {
    name: "Gado-Gado",
    category: "Sayuran",
    servingType: "porsi",
    servingWeight: 250,
    calories: 350,
    protein: 12,
    carbs: 30,
    fat: 20,
    fiber: 6,
    sugar: 8,
    sodium: 600,
    description: "Sayuran rebus dengan bumbu kacang & kerupuk.",
  },

  // ── Buah ───────────────────────────────────────────────────────
  {
    name: "Pisang Ambon",
    category: "Buah",
    servingType: "buah",
    servingWeight: 100,
    calories: 89,
    protein: 1.1,
    carbs: 23,
    fat: 0.3,
    fiber: 2.6,
    sugar: 12,
    sodium: 1,
  },
  {
    name: "Pepaya",
    category: "Buah",
    servingType: "gram",
    servingWeight: 100,
    calories: 43,
    protein: 0.5,
    carbs: 11,
    fat: 0.3,
    fiber: 1.7,
    sugar: 7.8,
    sodium: 8,
  },
  {
    name: "Semangka",
    category: "Buah",
    servingType: "gram",
    servingWeight: 100,
    calories: 30,
    protein: 0.6,
    carbs: 8,
    fat: 0.2,
    fiber: 0.4,
    sugar: 6,
    sodium: 1,
  },
  {
    name: "Apel",
    category: "Buah",
    servingType: "buah",
    servingWeight: 150,
    calories: 78,
    protein: 0.4,
    carbs: 21,
    fat: 0.3,
    fiber: 3.6,
    sugar: 15.6,
    sodium: 2,
  },
  {
    name: "Mangga",
    category: "Buah",
    servingType: "gram",
    servingWeight: 100,
    calories: 60,
    protein: 0.8,
    carbs: 15,
    fat: 0.4,
    fiber: 1.6,
    sugar: 13.7,
    sodium: 1,
  },

  // ── Minuman & Camilan ──────────────────────────────────────────
  {
    name: "Es Teh Manis",
    category: "Minuman & Camilan",
    servingType: "gelas",
    servingWeight: 250,
    calories: 90,
    protein: 0,
    carbs: 22,
    fat: 0,
    fiber: 0,
    sugar: 22,
    sodium: 10,
  },
  {
    name: "Jus Alpukat",
    category: "Minuman & Camilan",
    servingType: "gelas",
    servingWeight: 250,
    calories: 250,
    protein: 3,
    carbs: 20,
    fat: 18,
    fiber: 5,
    sugar: 12,
    sodium: 15,
    description: "Tanpa tambahan susu kental manis.",
  },
  {
    name: "Kerupuk Udang",
    category: "Minuman & Camilan",
    servingType: "keping",
    servingWeight: 4,
    calories: 20,
    protein: 0.2,
    carbs: 2.4,
    fat: 1,
    fiber: 0.04,
    sugar: 0.2,
    sodium: 40,
    description: "Nilai per 1 keping kerupuk udang goreng.",
  },
  {
    name: "Keripik Singkong",
    category: "Minuman & Camilan",
    servingType: "gram",
    servingWeight: 30,
    calories: 150,
    protein: 1,
    carbs: 18,
    fat: 8,
    fiber: 1,
    sugar: 1,
    sodium: 120,
  },
  {
    name: "Kolak Pisang",
    category: "Minuman & Camilan",
    servingType: "mangkuk",
    servingWeight: 200,
    calories: 220,
    protein: 2,
    carbs: 40,
    fat: 6,
    fiber: 3,
    sugar: 30,
    sodium: 50,
  },
];

async function main() {
  console.log("🌱 Seeding FoodCategory...");
  const categoryIdByName = new Map<CategoryName, string>();

  for (const name of CATEGORIES) {
    const category = await prisma.foodCategory.upsert({
      where: { name },
      update: {},
      create: { name },
    });
    categoryIdByName.set(name, category.id);
  }
  console.log(`   ${categoryIdByName.size} kategori siap.`);

  console.log("🌱 Seeding Food...");
  let created = 0;
  let skipped = 0;

  for (const food of FOODS) {
    const categoryId = categoryIdByName.get(food.category);
    if (!categoryId) {
      throw new Error(
        `Kategori "${food.category}" untuk food "${food.name}" tidak ditemukan — cek daftar CATEGORIES.`,
      );
    }

    // Food tidak punya unique constraint di schema, jadi idempotency
    // dicek manual by name supaya seed aman dijalankan berulang.
    const existing = await prisma.food.findFirst({
      where: { name: food.name, deletedAt: null },
      select: { id: true },
    });

    if (existing) {
      skipped++;
      continue;
    }

    await prisma.food.create({
      data: {
        name: food.name,
        categoryId,
        servingType: food.servingType,
        servingWeight: food.servingWeight,
        calories: food.calories,
        protein: food.protein,
        carbs: food.carbs,
        fat: food.fat,
        fiber: food.fiber,
        sugar: food.sugar,
        sodium: food.sodium,
        description: food.description,
      },
    });
    created++;
  }

  console.log(`   ${created} food dibuat, ${skipped} dilewati (sudah ada).`);
  console.log("✅ Seed selesai.");
}

main()
  .catch((error) => {
    console.error("❌ Seed gagal:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
