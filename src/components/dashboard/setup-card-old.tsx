"use client";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { 
  Sparkles, 
  User, 
  Activity, 
  Target, 
  ArrowRight,
  ArrowLeft,
  Heart,
  Zap,
  TrendingUp,
  TrendingDown,
  Minus,
  Circle
} from "lucide-react";
import { Button3D } from "react-3d-button";
import { toast } from "sonner";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

interface DashboardSetupCardProps {
  profileId: string;
  profile: {
    gender: string;
    birthDate: Date | null;
    heightCm: number | null;
    weightKg: number | null;
    activityLevel: string;
  };
  existingObjective: "LOSE" | "MAINTAIN" | "GAIN" | null;
}

const setupFormSchema = z.object({
  gender: z.enum(["MALE", "FEMALE"]),
  birthDate: z.string().min(1, "Tanggal lahir wajib diisi"),
  heightCm: z
    .string()
    .min(1, "Tinggi badan wajib diisi")
    .refine((v) => {
      const n = Number(v);
      return n >= 30 && n <= 250;
    }, "Tinggi badan tidak valid (30-250 cm)"),
  weightKg: z
    .string()
    .min(1, "Berat badan wajib diisi")
    .refine((v) => {
      const n = Number(v);
      return n >= 2 && n <= 300;
    }, "Berat badan tidak valid (2-300 kg)"),
  activityLevel: z.enum(["SEDENTARY", "LIGHT", "MODERATE", "ACTIVE", "VERY_ACTIVE"]),
  objective: z.enum(["LOSE", "MAINTAIN", "GAIN"]),
});

type SetupFormData = z.infer<typeof setupFormSchema>;

// Constants for steps
const STEPS = [
  { id: 1, title: "Data Pribadi", desc: "Informasi dasar Anda", icon: User },
  { id: 2, title: "Tingkat Aktivitas", desc: "Seberapa aktif Anda", icon: Activity },
  { id: 3, title: "Tujuan Nutrisi", desc: "Target yang ingin dicapai", icon: Target },
] as const;

export function DashboardSetupCard({
  profileId,
  profile,
  existingObjective,
}: DashboardSetupCardProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const [isSaving, setIsSaving] = useState(false);

  // Convert birthDate (ISO string dari server) ke format YYYY-MM-DD untuk date input
  const birthDateString = profile.birthDate
    ? new Date(profile.birthDate).toISOString().split("T")[0]
    : "";

  // Default gender: MALE/FEMALE only (UNSPECIFIED fallback ke MALE karena butuh untuk BMR)
  const defaultGender =
    profile.gender === "MALE" || profile.gender === "FEMALE" ? profile.gender : "MALE";

  // Default activity level with type safety
  const defaultActivityLevel = (
    ["SEDENTARY", "LIGHT", "MODERATE", "ACTIVE", "VERY_ACTIVE"].includes(profile.activityLevel)
      ? profile.activityLevel
      : "MODERATE"
  ) as "SEDENTARY" | "LIGHT" | "MODERATE" | "ACTIVE" | "VERY_ACTIVE";

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    setValue,
    trigger,
  } = useForm<SetupFormData>({
    resolver: zodResolver(setupFormSchema),
    defaultValues: {
      gender: defaultGender,
      birthDate: birthDateString,
      heightCm: profile.heightCm ? String(profile.heightCm) : "",
      weightKg: profile.weightKg ? String(profile.weightKg) : "",
      activityLevel: defaultActivityLevel,
      objective: existingObjective || "MAINTAIN",
    },
  });

  const selectedObjective = watch("objective");
  const watchedFields = watch();

  const onSubmit = async (data: SetupFormData) => {
    setIsSaving(true);

    try {
      const response = await fetch("/api/v1/goals/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profileId,
          gender: data.gender,
          birthDate: new Date(data.birthDate).toISOString(),
          heightCm: Number(data.heightCm),
          weightKg: Number(data.weightKg),
          activityLevel: data.activityLevel,
          objective: data.objective,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Gagal menyimpan setup");
      }

      toast.success("Setup berhasil! Dashboard siap digunakan.");
      window.location.reload();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Terjadi kesalahan");
    } finally {
      setIsSaving(false);
    }
  };

  // Step validation functions
  const validateStep1 = async () => {
    const fieldsToValidate: (keyof SetupFormData)[] = ["gender", "birthDate", "heightCm", "weightKg"];
    const isValid = await trigger(fieldsToValidate);
    return isValid;
  };

  const validateStep2 = async () => {
    const isValid = await trigger(["activityLevel"]);
    return isValid;
  };

  const handleNext = async () => {
    let isValid = false;
    
    if (currentStep === 1) {
      isValid = await validateStep1();
    } else if (currentStep === 2) {
      isValid = await validateStep2();
    }
    
    if (isValid) {
      setCurrentStep(prev => Math.min(prev + 1, STEPS.length));
    }
  };

  const handlePrev = () => {
    setCurrentStep(prev => Math.max(prev - 1, 1));
  };

  // Step content components
  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="space-y-6">
            <div className="text-center mb-6">
              <h3 className="text-lg font-semibold text-emerald-800 dark:text-emerald-200 mb-2">
                Informasi Pribadi
              </h3>
              <p className="text-sm text-emerald-600 dark:text-emerald-400">
                Tell us about yourself to personalize your experience
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {/* Gender */}
              <div className="space-y-2">
                <Label className="text-sm font-medium">Gender</Label>
                <Select
                  value={watchedFields.gender || defaultGender}
                  onValueChange={(value) => setValue("gender", value as "MALE" | "FEMALE")}
                >
                  <SelectTrigger className="h-10 border-emerald-200 focus:border-emerald-400">
                    <SelectValue placeholder="Pilih gender" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="MALE">👨 Laki-laki</SelectItem>
                    <SelectItem value="FEMALE">👩 Perempuan</SelectItem>
                  </SelectContent>
                </Select>
                {errors.gender && (
                  <p className="text-red-500 text-xs">{errors.gender.message}</p>
                )}
              </div>

              {/* Birth Date */}
              <div className="space-y-2">
                <Label className="text-sm font-medium">Tanggal Lahir</Label>
                <Input
                  type="date"
                  {...register("birthDate")}
                  className="h-10 border-emerald-200 focus:border-emerald-400 [&::-webkit-calendar-picker-indicator]:text-emerald-600"
                />
                {errors.birthDate && (
                  <p className="text-red-500 text-xs">{errors.birthDate.message}</p>
                )}
              </div>

              {/* Height */}
              <div className="space-y-2">
                <Label className="text-sm font-medium">Tinggi Badan (cm)</Label>
                <div className="relative">
                  <Input
                    type="number"
                    placeholder="165"
                    {...register("heightCm")}
                    className="h-10 pr-12 border-emerald-200 focus:border-emerald-400"
                  />
                  <Circle className="absolute right-3 top-2.5 size-4 text-emerald-400" />
                </div>
                {errors.heightCm && (
                  <p className="text-red-500 text-xs">{errors.heightCm.message}</p>
                )}
              </div>

              {/* Weight */}
              <div className="space-y-2">
                <Label className="text-sm font-medium">Berat Badan (kg)</Label>
                <div className="relative">
                  <Input
                    type="number"
                    placeholder="62"
                    {...register("weightKg")}
                    className="h-10 pr-12 border-emerald-200 focus:border-emerald-400"
                  />
                  <Heart className="absolute right-3 top-2.5 size-4 text-emerald-400" />
                </div>
                {errors.weightKg && (
                  <p className="text-red-500 text-xs">{errors.weightKg.message}</p>
                )}
              </div>
            </div>
          </div>
        );

      case 2:
        return (
          <div className="space-y-6">
            <div className="text-center mb-6">
              <h3 className="text-lg font-semibold text-emerald-800 dark:text-emerald-200 mb-2">
                Tingkat Aktivitas
              </h3>
              <p className="text-sm text-emerald-600 dark:text-emerald-400">
                Seberapa aktif Anda dalam aktivitas sehari-hari
              </p>
            </div>

            <div className="space-y-3">
              <Label className="text-sm font-medium">Pilih level aktivitas Anda</Label>
              <Select
                value={watchedFields.activityLevel || defaultActivityLevel}
                onValueChange={(value) => setValue("activityLevel", value as any)}
              >
                <SelectTrigger className="h-12 border-emerald-200 focus:border-emerald-400">
                  <SelectValue placeholder="Pilih tingkat aktivitas" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="SEDENTARY">
                    <div className="flex items-center gap-3">
                      <div className="w-3 h-3 bg-blue-400 rounded-full"></div>
                      <div>
                        <div className="font-medium">Sangat Ringan</div>
                        <div className="text-xs text-gray-500">Duduk sepanjang hari</div>
                      </div>
                    </div>
                  </SelectItem>
                  <SelectItem value="LIGHT">
                    <div className="flex items-center gap-3">
                      <div className="w-3 h-3 bg-green-400 rounded-full"></div>
                      <div>
                        <div className="font-medium">Ringan</div>
                        <div className="text-xs text-gray-500">Beraktivitas ringan 1-3 hari/minggu</div>
                      </div>
                    </div>
                  </SelectItem>
                  <SelectItem value="MODERATE">
                    <div className="flex items-center gap-3">
                      <div className="w-3 h-3 bg-yellow-400 rounded-full"></div>
                      <div>
                        <div className="font-medium">Sedang</div>
                        <div className="text-xs text-gray-500">Beraktivitas sedang 3-5 hari/minggu</div>
                      </div>
                    </div>
                  </SelectItem>
                  <SelectItem value="ACTIVE">
                    <div className="flex items-center gap-3">
                      <div className="w-3 h-3 bg-orange-400 rounded-full"></div>
                      <div>
                        <div className="font-medium">Aktif</div>
                        <div className="text-xs text-gray-500">Beraktivitas berat 6-7 hari/minggu</div>
                      </div>
                    </div>
                  </SelectItem>
                  <SelectItem value="VERY_ACTIVE">
                    <div className="flex items-center gap-3">
                      <div className="w-3 h-3 bg-red-400 rounded-full"></div>
                      <div>
                        <div className="font-medium">Sangat Aktif</div>
                        <div className="text-xs text-gray-500">Beraktivitas berat setiap hari</div>
                      </div>
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
              {errors.activityLevel && (
                <p className="text-red-500 text-xs">{errors.activityLevel.message}</p>
              )}
            </div>
          </div>
        );

      case 3:
        return (
          <div className="space-y-6">
            <div className="text-center mb-6">
              <h3 className="text-lg font-semibold text-emerald-800 dark:text-emerald-200 mb-2">
                Tujuan Nutrisi
              </h3>
              <p className="text-sm text-emerald-600 dark:text-emerald-400">
                Pilih target yang ingin Anda capai
              </p>
            </div>

            {/* Objective Cards */}
            <div className="grid grid-cols-1 gap-4">
              {[
                { value: "LOSE", label: "Turunkan Berat", desc: "Menurunkan berat badan secara sehat", icon: TrendingDown, color: "from-red-400 to-pink-400", bgColor: "bg-red-50 dark:bg-red-900/20" },
                { value: "MAINTAIN", label: "Pertahankan", desc: "Mempertahankan berat badan ideal", icon: Minus, color: "from-blue-400 to-indigo-400", bgColor: "bg-blue-50 dark:bg-blue-900/20" },
                { value: "GAIN", label: "Naikkan Berat", desc: "Menambah berat badan atau otot", icon: TrendingUp, color: "from-green-400 to-emerald-400", bgColor: "bg-green-50 dark:bg-green-900/20" },
              ].map((objective) => {
                const Icon = objective.icon;
                const isSelected = selectedObjective === objective.value;
                return (
                  <label
                    key={objective.value}
                    className={cn(
                      "relative cursor-pointer rounded-xl border-2 p-4 transition-all duration-200 hover:scale-[1.02]",
                      isSelected
                        ? "border-emerald-400 bg-emerald-50 dark:bg-emerald-900/20 shadow-lg"
                        : "border-gray-200 hover:border-emerald-300 hover:bg-emerald-25",
                    )}
                  >
                    <input
                      type="radio"
                      value={objective.value}
                      {...register("objective")}
                      className="sr-only"
                    />
                    <div className="flex items-center gap-4">
                      <div className={cn(
                        "p-3 rounded-xl bg-gradient-to-br text-white shadow-lg",
                        objective.color
                      )}>
                        <Icon className="size-6" />
                      </div>
                      <div className="flex-1">
                        <h4 className="font-semibold text-gray-900 dark:text-gray-100">
                          {objective.label}
                        </h4>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          {objective.desc}
                        </p>
                      </div>
                      {isSelected && (
                        <Zap className="size-5 text-emerald-500 animate-pulse" />
                      )}
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="relative w-full max-w-4xl mx-auto">
      {/* Background Ornamental Elements */}
      <div className="absolute inset-0 -m-8 overflow-hidden pointer-events-none">
        <div className="absolute top-10 left-10 w-20 h-20 bg-emerald-200/30 rounded-full blur-xl animate-pulse"></div>
        <div className="absolute top-32 right-20 w-16 h-16 bg-blue-200/30 rounded-full blur-lg animate-pulse delay-300"></div>
        <div className="absolute bottom-20 left-1/4 w-24 h-24 bg-purple-200/20 rounded-full blur-2xl animate-pulse delay-700"></div>
        <div className="absolute bottom-32 right-10 w-12 h-12 bg-pink-200/40 rounded-full blur-lg animate-pulse delay-1000"></div>
        
        {/* Floating Orbs */}
        <div className="absolute top-1/4 left-8 w-4 h-4 bg-emerald-400/20 rounded-full animate-bounce delay-200"></div>
        <div className="absolute top-1/3 right-16 w-3 h-3 bg-blue-400/20 rounded-full animate-bounce delay-500"></div>
        <div className="absolute bottom-1/3 left-20 w-5 h-5 bg-purple-400/20 rounded-full animate-bounce delay-1000"></div>
        <div className="absolute top-1/2 right-1/3 w-4 h-4 bg-pink-400/20 rounded-full animate-bounce delay-700"></div>
      </div>

      <Card className="relative backdrop-blur-sm bg-white/80 dark:bg-gray-900/80 border border-emerald-200/50 shadow-2xl">
        <CardHeader className="bg-gradient-to-r from-emerald-500 via-emerald-600 to-emerald-700 text-white rounded-t-xl pb-6 relative overflow-hidden">
          {/* Header Background Ornaments */}
          <div className="absolute inset-0 bg-gradient-to-r from-emerald-600/20 to-transparent"></div>
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -translate-y-16 translate-x-16"></div>
          <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/5 rounded-full translate-y-12 -translate-x-12"></div>
          
          <div className="relative z-10">
            <CardTitle className="flex items-center gap-3 text-lg">
              <div className="p-2 bg-white/20 rounded-lg">
                <Sparkles className="size-5" />
              </div>
              <div>
                <div>Selamat datang di Avyra! 🌟</div>
                <p className="text-emerald-100/90 text-sm font-normal mt-1">
                  Mari mulai perjalanan nutrisi yang personalize untuk Anda
                </p>
              </div>
            </CardTitle>
          </div>
        </CardHeader>

        <CardContent className="p-8">
          {/* Progress Steps */}
          <div className="flex items-center justify-between mb-8 relative">
            {STEPS.map((step, index) => {
              const StepIcon = step.icon;
              const isCompleted = currentStep > step.id;
              const isCurrent = currentStep === step.id;
              
              return (
                <div key={step.id} className="flex items-center flex-1">
                  <div className="flex flex-col items-center">
                    <div className={cn(
                      "w-12 h-12 rounded-full flex items-center justify-center transition-all duration-300 relative",
                      isCompleted 
                        ? "bg-emerald-500 text-white shadow-lg" 
                        : isCurrent 
                        ? "bg-emerald-100 border-2 border-emerald-400 text-emerald-600 dark:bg-emerald-900 dark:text-emerald-300" 
                        : "bg-gray-100 text-gray-400 dark:bg-gray-800"
                    )}>
                      {isCompleted ? (
                        <div className="w-6 h-0.5 bg-white rounded-full"></div>
                      ) : (
                        <StepIcon className="size-5" />
                      )}
                    </div>
                    <div className="mt-2 text-center">
                      <div className={cn(
                        "text-sm font-medium",
                        isCurrent ? "text-emerald-600 dark:text-emerald-400" : "text-gray-500"
                      )}>
                        {step.title}
                      </div>
                      <div className="text-xs text-gray-400 max-w-16">
                        {step.desc}
                      </div>
                    </div>
                  </div>
                  
                  {/* Connector Line */}
                  {index < STEPS.length - 1 && (
                    <div className="flex-1 h-0.5 mx-4 relative">
                      <div className="absolute inset-0 bg-gray-200 dark:bg-gray-700"></div>
                      <div className={cn(
                        "absolute inset-0 bg-emerald-400 transition-all duration-500",
                        isCompleted ? "w-full" : "w-0"
                      )}></div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Form Content */}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
            {/* Step Content */}
            <div className="transition-all duration-300">
              {renderStepContent()}
            </div>

            {/* Navigation Buttons */}
            <div className="flex justify-between pt-6 border-t border-emerald-100 dark:border-emerald-800">
              <button
                type="button"
                onClick={handlePrev}
                disabled={currentStep === 1}
                className={cn(
                  "flex items-center gap-2 px-6 py-3 rounded-lg border transition-all",
                  currentStep === 1 
                    ? "opacity-0 pointer-events-none" 
                    : "hover:bg-emerald-50 dark:hover:bg-emerald-900/20 border-emerald-200 text-emerald-700 dark:text-emerald-300"
                )}
              >
                <ArrowLeft className="size-4" />
                Sebelumnya
              </button>

              {currentStep < STEPS.length ? (
                <button
                  type="button"
                  onClick={handleNext}
                  className="flex items-center gap-2 px-6 py-3 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg transition-all font-medium"
                >
                  Selanjutnya
                  <ArrowRight className="size-4" />
                </button>
              ) : (
                <Button3D
                  type="success"
                  size="lg"
                  rounded="lg"
                  className="px-8 py-3"
                  disabled={isSaving}
                >
                  <Sparkles className="size-4" />
                  {isSaving ? "Menyimpan..." : "Mulai Sekarang"}
                </Button3D>
              )}
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Bottom Orbital Elements */}
      <div className="absolute -bottom-4 -left-4 w-8 h-8 bg-emerald-300/30 rounded-full blur-md animate-pulse"></div>
      <div className="absolute -bottom-6 -right-6 w-12 h-12 bg-blue-300/20 rounded-full blur-lg animate-pulse delay-500"></div>
    </div>
  );
}
