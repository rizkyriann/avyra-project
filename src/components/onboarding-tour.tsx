"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { driver, type DriveStep, type Driver, type DriverHook } from "driver.js";
import { toast } from "sonner";

type TourPhase = "dashboard" | "profile" | "goals" | "meal";

interface TourState {
  phase: TourPhase;
  completed: boolean;
}

const STORAGE_VERSION = "v1";
const PHASE_PATHS: Record<TourPhase, string> = {
  dashboard: "/dashboard",
  profile: "/profiles",
  goals: "/settings/goals",
  meal: "/dashboard",
};
const FIRST_TARGETS: Record<TourPhase, string> = {
  dashboard: '[data-tour="dashboard-macros"]',
  profile: '[data-tour="profile-card"]',
  goals: '[data-tour="goals-profile"]',
  meal: '[data-tour="dashboard-add-meal"]',
};

function storageKey(userId: string) {
  return `avyra-onboarding-${STORAGE_VERSION}-${userId}`;
}

function readTourState(userId: string): TourState | null {
  try {
    const raw = window.localStorage.getItem(storageKey(userId));
    if (!raw) return null;

    const parsed = JSON.parse(raw) as Partial<TourState>;
    if (
      (parsed.phase === "dashboard" ||
        parsed.phase === "profile" ||
        parsed.phase === "goals" ||
        parsed.phase === "meal") &&
      typeof parsed.completed === "boolean"
    ) {
      return parsed as TourState;
    }
  } catch {
    // Ignore unavailable or malformed browser storage.
  }

  return null;
}

function writeTourState(userId: string, state: TourState) {
  try {
    window.localStorage.setItem(storageKey(userId), JSON.stringify(state));
  } catch {
    // The tour can still run when browser storage is unavailable.
  }
}

function waitForElement(selector: string, timeout = 10000) {
  return new Promise<boolean>((resolve) => {
    const startedAt = Date.now();

    const check = () => {
      if (document.querySelector(selector)) {
        resolve(true);
        return;
      }

      if (Date.now() - startedAt >= timeout) {
        resolve(false);
        return;
      }

      window.setTimeout(check, 100);
    };

    check();
  });
}

function makeSteps(phase: TourPhase): DriveStep[] {
  const step = (
    element: string,
    title: string,
    description: string,
    options: Partial<DriveStep> = {},
  ): DriveStep => ({
    element,
    popover: { title, description },
    ...options,
  });

  if (phase === "dashboard") {
    return [
      step(
        '[data-tour="dashboard-macros"]',
        "Ringkasan nutrisi",
        "Pantau kalori, protein, karbohidrat, lemak, dan serat harianmu dari sini.",
      ),
      step(
        '[data-tour="dashboard-summary"]',
        "Summary harian dan mingguan",
        "Gunakan grafik ini untuk melihat pola konsumsi nutrisi hari ini atau sepanjang minggu.",
      ),
      step(
        '[data-tour="dashboard-meal"]',
        "Today's Log",
        "Semua makanan yang kamu catat hari ini akan dirangkum di bagian ini.",
      ),
      step(
        '[data-tour="dashboard-streak"]',
        "Goal streak",
        "Streak membantu kamu membangun kebiasaan mencatat makanan secara konsisten.",
      ),
      step(
        '[data-tour="dashboard-add-meal"]',
        "Add Meal",
        "Nanti kita akan mencoba tombol ini untuk mencatat makanan pertamamu.",
        { disableActiveInteraction: true },
      ),
      {
        popover: {
          title: "Mulai dengan mengisi profil",
          description:
            "Data profil diperlukan agar rekomendasi kalori dan makro lebih sesuai untukmu. Klik Lanjut untuk membuka halaman profil.",
          showButtons: ["next", "previous"],
        },
      },
    ];
  }

  if (phase === "profile") {
    return [
      step(
        '[data-tour="profile-card"]',
        "Profil aktif",
        "Isi data profil aktif agar Avyra dapat menghitung kebutuhan nutrisi harianmu.",
      ),
      step(
        '[data-tour="profile-edit"]',
        "Edit profil",
        "Klik tombol ini untuk membuka form pengisian data profil.",
        {
          advanceOnClick: true,
          popover: {
            title: "Edit profil",
            description: "Klik tombol Edit profil untuk membuka form pengisian data profil.",
            showButtons: ["close"],
          },
        },
      ),
      step("#profile-name", "Nama lengkap", "Masukkan nama yang ingin digunakan di aplikasi.", {
        waitForElement: 5000,
      }),
      step(
        "#profile-gender",
        "Jenis kelamin",
        "Pilih jenis kelamin untuk membantu perhitungan kebutuhan nutrisi.",
        {
          waitForElement: 5000,
        },
      ),
      step(
        "#profile-birth-date",
        "Tanggal lahir",
        "Isi tanggal lahir agar rekomendasi lebih personal.",
        {
          waitForElement: 5000,
        },
      ),
      step("#profile-height", "Tinggi badan", "Masukkan tinggi badan dalam sentimeter.", {
        waitForElement: 5000,
      }),
      step("#profile-weight", "Berat badan", "Masukkan berat badan dalam kilogram.", {
        waitForElement: 5000,
      }),
      step("#profile-activity-level", "Tingkat aktivitas", "Pilih tingkat aktivitas harianmu.", {
        waitForElement: 5000,
      }),
      {
        popover: {
          title: "Simpan data profil",
          description:
            "Klik Simpan pada form profil, lalu tekan Lanjut untuk mengatur nutrition goals.",
          showButtons: ["next", "previous"],
        },
      },
    ];
  }

  if (phase === "goals") {
    return [
      step(
        '[data-tour="goals-profile"]',
        "Nutrition goals",
        "Halaman ini digunakan untuk menentukan target harian sesuai tujuan dan kondisi profilmu.",
      ),
      step(
        '[data-tour="goals-objective"]',
        "Pilih tujuan",
        "Pilih apakah kamu ingin menurunkan, mempertahankan, atau menaikkan berat badan.",
      ),
      step(
        '[data-tour="goals-suggest"]',
        "Auto-suggest target",
        "Klik tombol ini untuk mendapatkan rekomendasi kalori dan makro berdasarkan data profil.",
        {
          advanceOnClick: true,
          popover: {
            title: "Auto-suggest target",
            description:
              "Klik tombol ini untuk mendapatkan rekomendasi kalori dan makro berdasarkan data profil.",
            showButtons: ["close"],
          },
        },
      ),
      step(
        '[data-tour="goals-suggestion-card"]',
        "Review rekomendasi",
        "Periksa rekomendasi yang dihasilkan sebelum menerapkannya ke form goals.",
        { waitForElement: 5000 },
      ),
      step(
        '[data-tour="goals-accept"]',
        "Gunakan rekomendasi",
        "Klik tombol ini untuk memasukkan nilai rekomendasi ke konfigurasi goals.",
        { advanceOnClick: true, waitForElement: 5000, skipMissingElement: true },
      ),
      step(
        '[data-tour="goals-macro-config"]',
        "Atur pembagian makro",
        "Kamu tetap dapat mengubah persentase protein, karbohidrat, dan lemak melalui slider ini.",
      ),
      step('[data-tour="goals-protein"]', "Protein", "Sesuaikan porsi protein jika diperlukan."),
      step(
        '[data-tour="goals-carbs"]',
        "Carbohydrates",
        "Sesuaikan porsi karbohidrat jika diperlukan.",
      ),
      step('[data-tour="goals-fat"]', "Fat", "Sesuaikan porsi lemak jika diperlukan."),
      {
        popover: {
          title: "Simpan nutrition goals",
          description:
            "Klik Save goals, lalu tekan Lanjut untuk kembali ke dashboard dan mencoba Add Meal.",
          showButtons: ["next", "previous"],
        },
      },
    ];
  }

  return [
    step(
      '[data-tour="dashboard-add-meal"]',
      "Catat makanan",
      "Klik Add Meal untuk memilih cara menambahkan makanan.",
      {
        advanceOnClick: true,
        popover: {
          title: "Catat makanan",
          description: "Klik Add Meal untuk memilih cara menambahkan makanan.",
          showButtons: ["close"],
        },
      },
    ),
    step(
      '[data-tour="meal-method-search"]',
      "Pilih dari database",
      "Pilih Search food & recipes untuk mencari makanan atau resep yang sudah tersedia di database Avyra.",
      {
        advanceOnClick: true,
        waitForElement: 5000,
        popover: {
          title: "Pilih dari database",
          description:
            "Pilih Search food & recipes untuk mencari makanan atau resep yang sudah tersedia di database Avyra.",
          showButtons: ["close"],
        },
      },
    ),
    step(
      '[data-tour="meal-search"]',
      "Cari makanan",
      "Ketik nama makanan, lalu pilih hasil yang sesuai dari database Avyra.",
      { waitForElement: 5000 },
    ),
    step(
      '[data-tour="meal-type"]',
      "Pilih waktu makan",
      "Tentukan apakah makanan ini termasuk breakfast, lunch, dinner, atau snack.",
      { waitForElement: 5000 },
    ),
    step(
      '[data-tour="meal-save"]',
      "Simpan catatan",
      "Setelah memilih makanan dan jumlahnya, klik Save untuk memasukkannya ke diary.",
      { waitForElement: 5000 },
    ),
    {
      popover: {
        title: "Kamu siap menggunakan Avyra",
        description:
          "Catat makanan secara rutin untuk mendapatkan ringkasan nutrisi yang lebih berguna.",
        showButtons: ["next", "previous"],
      },
    },
  ];
}

export function OnboardingTour({ userId }: { userId: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const activeDriverRef = useRef<Driver | null>(null);

  useEffect(() => {
    const storedState = readTourState(userId);
    const phase = storedState?.phase ?? (pathname === "/dashboard" ? "dashboard" : null);

    if (!phase || storedState?.completed || pathname !== PHASE_PATHS[phase]) return;

    if (!storedState) {
      writeTourState(userId, { phase, completed: false });
    }

    let cancelled = false;

    const transition = (nextPhase: TourPhase, nextPath: string, currentDriver: Driver) => {
      writeTourState(userId, { phase: nextPhase, completed: false });
      activeDriverRef.current = null;
      currentDriver.destroy();
      router.push(nextPath);
    };

    const finishOrContinue: DriverHook = (_element, _step, { driver: currentDriver }) => {
      if (phase === "dashboard") {
        transition("profile", PHASE_PATHS.profile, currentDriver);
        return;
      }

      if (phase === "profile") {
        const profileCard = document.querySelector('[data-tour="profile-card"]');
        if (profileCard?.getAttribute("data-tour-profile-saved") !== "true") {
          toast.error("Simpan data profil terlebih dahulu.");
          return;
        }
        transition("goals", PHASE_PATHS.goals, currentDriver);
        return;
      }

      if (phase === "goals") {
        const goalsForm = document.querySelector('[data-tour="goals-form"]');
        if (goalsForm?.getAttribute("data-tour-goals-saved") !== "true") {
          toast.error("Simpan nutrition goals terlebih dahulu.");
          return;
        }
        transition("meal", PHASE_PATHS.meal, currentDriver);
        return;
      }

      writeTourState(userId, { phase: "meal", completed: true });
      activeDriverRef.current = null;
      currentDriver.destroy();
    };

    const start = async () => {
      const targetReady = await waitForElement(FIRST_TARGETS[phase]);
      if (!targetReady || cancelled) return;

      const tour = driver({
        steps: makeSteps(phase),
        animate: true,
        duration: 250,
        smoothScroll: true,
        allowClose: true,
        allowScroll: true,
        overlayOpacity: 0.55,
        stagePadding: 8,
        stageRadius: 12,
        popoverClass: "avyra-tour-popover",
        showProgress: true,
        progressText: "{{current}} dari {{total}}",
        nextBtnText: "Lanjut",
        prevBtnText: "Kembali",
        doneBtnText:
          phase === "dashboard"
            ? "Isi profil"
            : phase === "profile"
              ? "Ke goals"
              : phase === "goals"
                ? "Ke dashboard"
                : "Selesai",
        onDoneClick: finishOrContinue,
      });

      activeDriverRef.current = tour;
      tour.drive();
    };

    void start();

    return () => {
      cancelled = true;
      activeDriverRef.current?.destroy();
      activeDriverRef.current = null;
    };
  }, [pathname, router, userId]);

  return null;
}
