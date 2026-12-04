import type { LucideIcon } from "lucide-react";
import {
  Activity,
  Apple,
  BarChart3,
  ChefHat,
  Clock3,
  Command,
  Eye,
  RefreshCw,
  Scale,
  Search,
  Sparkles,
  Target,
  UserRound,
  Users,
} from "lucide-react";
import Image from "next/image";
import { Marketing3DLink } from "@/components/marketing-3d-link";
import { dummyDashboardData } from "@/lib/dummy-dashboard-data";

type Step = {
  number: string;
  icon: LucideIcon;
  title: string;
  description: string;
};

type Feature = {
  icon: LucideIcon;
  title: string;
  description: string;
  tone: string;
};

const steps: Step[] = [
  {
    number: "01",
    icon: Search,
    title: "Search",
    description: "Choose a curated food or one of your own saved recipes.",
  },
  {
    number: "02",
    icon: Scale,
    title: "Set the quantity",
    description: "Use grams or a familiar serving such as a piece, cup, or bowl.",
  },
  {
    number: "03",
    icon: Sparkles,
    title: "See the result",
    description: "Calories and macros are calculated instantly. No manual nutrition math.",
  },
];

const features: Feature[] = [
  {
    icon: Target,
    title: "Personal daily goals",
    description: "Set calorie and macro targets with guidance based on BMR and TDEE.",
    tone: "bg-accent/20 text-accent-foreground",
  },
  {
    icon: BarChart3,
    title: "Nutrition analytics",
    description: "Turn a week of meals into trends that are easy to understand.",
    tone: "bg-info/10 text-info",
  },
  {
    icon: Command,
    title: "Fast meal tracking",
    description: "Quick-add a meal in under 30 seconds or open search with Cmd/Ctrl+K.",
    tone: "bg-primary/10 text-primary",
  },
  {
    icon: ChefHat,
    title: "Reusable recipes",
    description: "Build a recipe once, calculate it automatically, and log it whenever you cook.",
    tone: "bg-danger/10 text-danger",
  },
];

const familyBenefits = [
  {
    icon: Target,
    text: "Separate goals and nutrition history for every family member",
  },
  {
    icon: RefreshCw,
    text: "Switch profiles without signing in again",
  },
  {
    icon: Eye,
    text: "Keep a clear view of a child's nutrition without mixing records",
  },
];

const heroMacros = [
  {
    label: "Calories",
    value: "542",
    unit: "kcal",
    position: "lg:top-[15%] lg:left-[12%]",
  },
  {
    label: "Protein",
    value: "32",
    unit: "g",
    position: "lg:bottom-[20%] lg:right-[12%]",
  },
];

const heroFeatures = [
  { icon: Apple, title: "Curated foods" },
  { icon: Target, title: "Personal goals" },
  { icon: Users, title: "Family profiles" },
  { icon: ChefHat, title: "Reusable recipes" },
];

function SectionHeading({
  eyebrow,
  title,
  description,
  centered = false,
}: {
  eyebrow: string;
  title: string;
  description: string;
  centered?: boolean;
}) {
  return (
    <div className={centered ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}>
      <p className="text-primary text-xs font-bold tracking-[0.18em] uppercase">{eyebrow}</p>
      <h2 className="text-foreground mt-2 text-3xl leading-tight font-bold tracking-tight sm:text-4xl">
        {title}
      </h2>
      <p className="text-muted-foreground mt-2 text-base leading-relaxed sm:text-lg">
        {description}
      </p>
    </div>
  );
}

function Hero() {
  return (
    <section className="border-border/60 shadow-primary/10 relative overflow-hidden rounded-3xl border shadow-xl">
      <Image
        src="/background_hero.jpg"
        alt=""
        fill
        preload
        sizes="(max-width: 1280px) 100vw, 1200px"
        className="object-cover object-[68%_center] lg:object-center"
      />

      <div className="relative grid min-h-[400px] lg:grid-cols-[0.95fr_1.05fr]">
        <div className="flex flex-col justify-center px-5 py-7 sm:px-10 lg:px-12 lg:py-8">
          <h1 className="text-foreground max-w-xl text-3xl leading-[1.05] font-bold tracking-tight sm:text-4xl lg:text-4xl">
            Know what you eat. <span className="text-primary">Eat better</span> every day.
          </h1>

          <p className="text-foreground/75 mt-3 max-w-lg text-sm leading-relaxed sm:text-base">
            Track calories and macros from a curated Indonesian food database. Avyra handles the
            calculation for you.
          </p>

          <div className="mt-5 flex flex-col gap-2 sm:flex-row">
            <Marketing3DLink
              href="/dashboard"
              variant="success"
              size="lg"
              showArrow
              fullWidth
              className="sm:w-auto"
            >
              Start Tracking Free
            </Marketing3DLink>
            <Marketing3DLink
              href="/demo"
              variant="secondary"
              size="lg"
              fullWidth
              className="sm:w-auto"
            >
              View Product Demo
            </Marketing3DLink>
          </div>
        </div>

        <div className="relative hidden lg:block" aria-hidden="true">
          {heroMacros.map((macro, index) => (
            <div
              key={macro.label}
              className={`hero-float-card border-primary/15 absolute min-w-36 rounded-2xl border bg-white/85 p-4 text-center shadow-lg backdrop-blur-md ${macro.position}`}
              style={{ animationDelay: `${index * 0.7}s` }}
            >
              <p className="text-primary text-xs font-bold tracking-wide uppercase">
                {macro.label}
              </p>
              <p className="text-foreground mt-1 text-2xl font-bold tabular-nums">
                {macro.value}
                <span className="text-muted-foreground ml-1 text-sm font-medium">{macro.unit}</span>
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="relative mx-2 mb-2 grid grid-cols-2 gap-1 rounded-2xl border border-white/80 bg-white/90 p-1 shadow-sm backdrop-blur-md sm:mx-4 sm:grid-cols-4 lg:mx-6 lg:mb-3">
        {heroFeatures.map((feature) => {
          const FeatureIcon = feature.icon;
          return (
            <div key={feature.title} className="flex min-h-9 items-center gap-2 rounded-xl px-2">
              <span className="bg-primary/10 text-primary flex size-7 shrink-0 items-center justify-center rounded-lg">
                <FeatureIcon className="size-4" aria-hidden="true" />
              </span>
              <span className="text-foreground text-xs font-semibold sm:text-sm">
                {feature.title}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function FamilyProfilePreview() {
  const profiles = [
    { name: "You", detail: "1,850 / 2,000 kcal", progress: 93, active: true },
    { name: "Partner", detail: "1,420 / 1,800 kcal", progress: 79, active: false },
    { name: "Child", detail: "1,110 / 1,600 kcal", progress: 69, active: false },
  ];

  return (
    <div className="border-primary/15 bg-card mx-auto w-full max-w-md rounded-3xl border p-5 shadow-lg">
      <div className="border-border flex items-center justify-between border-b pb-4">
        <div>
          <p className="text-primary text-xs font-bold tracking-wider uppercase">Profiles</p>
          <h3 className="text-foreground mt-1 text-xl font-bold">Your household</h3>
        </div>
        <span className="bg-primary/10 text-primary flex size-11 items-center justify-center rounded-xl">
          <Users className="size-5" aria-hidden="true" />
        </span>
      </div>

      <div className="mt-4 space-y-3">
        {profiles.map((profile) => (
          <div
            key={profile.name}
            className={`rounded-2xl border p-5 ${
              profile.active ? "border-primary/35 bg-primary/5" : "border-border bg-background"
            }`}
          >
            <div className="flex items-center gap-3">
              <span
                className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${
                  profile.active ? "bg-primary text-primary-foreground" : "bg-muted text-primary"
                }`}
              >
                <UserRound className="size-5" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-foreground font-semibold">{profile.name}</p>
                  {profile.active ? (
                    <span className="text-primary text-[10px] font-bold tracking-wide uppercase">
                      Active
                    </span>
                  ) : null}
                </div>
                <p className="text-muted-foreground mt-0.5 text-xs">{profile.detail}</p>
              </div>
            </div>
            <div
              className="bg-muted mt-3 h-1.5 overflow-hidden rounded-full"
              role="progressbar"
              aria-label={`${profile.name} calorie progress`}
              aria-valuenow={profile.progress}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="bg-primary h-full rounded-full"
                style={{ width: `${profile.progress}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ProductPreview() {
  const { today, last7Days, goalProgress } = dummyDashboardData;
  const calorieGoal = 2000;
  const calorieProgress = Math.min(100, Math.round((today.totals.calories / calorieGoal) * 100));
  const maxCalories = Math.max(...last7Days.days.map((day) => day.totals.calories), 1);
  const macroRows = [
    { label: "Protein", value: today.totals.protein, goal: 150, color: "bg-chart-1" },
    { label: "Carbs", value: today.totals.carbs, goal: 250, color: "bg-chart-3" },
    { label: "Fat", value: today.totals.fat, goal: 70, color: "bg-chart-2" },
  ];

  return (
    <div className="border-primary/25 bg-card min-w-0 overflow-hidden rounded-3xl border shadow-md">
      <div className="border-border bg-muted/30 flex items-center gap-2 border-b px-5 py-2">
        <span className="bg-danger/70 size-2.5 rounded-full" />
        <span className="bg-accent/80 size-2.5 rounded-full" />
        <span className="bg-primary/70 size-2.5 rounded-full" />
        <span className="text-muted-foreground ml-2 text-xs font-medium">Product preview</span>
      </div>

      <div className="p-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-primary text-xs font-bold tracking-wider uppercase">Today</p>
            <h3 className="text-foreground mt-1 text-xl font-bold">Daily nutrition</h3>
          </div>
          <span className="border-primary/20 bg-primary/5 text-primary inline-flex w-fit items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold">
            <Activity className="size-4" aria-hidden="true" />
            {today.mealCount} meals logged
          </span>
        </div>

        <div className="mt-5 grid min-w-0 gap-4 md:grid-cols-[0.9fr_1.1fr]">
          <div className="border-primary/15 bg-background min-w-0 rounded-2xl border p-5">
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="text-muted-foreground text-xs font-semibold">Calories</p>
                <p className="text-foreground mt-1 text-3xl font-bold tabular-nums">
                  {today.totals.calories.toLocaleString("en-US")}
                </p>
              </div>
              <p className="text-muted-foreground text-xs">
                of {calorieGoal.toLocaleString("en-US")} kcal
              </p>
            </div>
            <div
              className="bg-muted mt-4 h-2 overflow-hidden rounded-full"
              role="progressbar"
              aria-label="Daily calorie progress"
              aria-valuenow={calorieProgress}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="bg-primary h-full rounded-full"
                style={{ width: `${calorieProgress}%` }}
              />
            </div>

            <div className="mt-5 space-y-4">
              {macroRows.map((macro) => {
                const progress = Math.min(100, Math.round((macro.value / macro.goal) * 100));
                return (
                  <div key={macro.label}>
                    <div className="flex items-center justify-between gap-3 text-xs">
                      <span className="text-foreground font-semibold">{macro.label}</span>
                      <span className="text-muted-foreground tabular-nums">
                        {macro.value} / {macro.goal}g
                      </span>
                    </div>
                    <div className="bg-muted mt-1.5 h-1.5 overflow-hidden rounded-full">
                      <div
                        className={`${macro.color} h-full rounded-full`}
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="border-primary/15 bg-background min-w-0 rounded-2xl border p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-foreground text-sm font-bold">Last 7 days</p>
                <p className="text-muted-foreground mt-0.5 text-xs">Daily calorie pattern</p>
              </div>
              <span className="bg-accent/15 text-accent-foreground rounded-full px-2.5 py-1 text-xs font-bold">
                {goalProgress.currentStreak} day streak
              </span>
            </div>
            <div
              className="mt-5 flex h-44 items-end justify-between gap-2"
              role="img"
              aria-label={`Seven day calorie chart. Average ${last7Days.average.calories} calories per day.`}
            >
              {last7Days.days.map((day) => {
                const height = Math.max(18, Math.round((day.totals.calories / maxCalories) * 100));
                const label = new Intl.DateTimeFormat("en-US", {
                  weekday: "short",
                  timeZone: "UTC",
                }).format(new Date(`${day.date}T00:00:00.000Z`));
                return (
                  <div
                    key={day.date}
                    className="flex h-full min-w-0 flex-1 flex-col justify-end gap-2"
                  >
                    <div className="bg-muted relative flex-1 overflow-hidden rounded-md">
                      <div
                        className="bg-primary absolute right-0 bottom-0 left-0 rounded-md"
                        style={{ height: `${height}%` }}
                      />
                    </div>
                    <span className="text-muted-foreground text-center text-[10px] font-semibold">
                      {label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function SearchResultCard({
  name,
  label,
  description,
  image,
}: {
  name: string;
  label: string;
  description: string;
  image: string;
}) {
  return (
    <article className="border-primary/20 bg-card overflow-hidden rounded-2xl border shadow-sm">
      <div className="flex gap-4 p-5">
        <div className="relative size-20 shrink-0 overflow-hidden rounded-xl">
          <Image src={image} alt="" fill sizes="80px" className="object-cover" />
        </div>
        <div className="min-w-0 flex-1">
          <span className="text-primary text-[10px] font-bold tracking-wide uppercase">
            {label}
          </span>
          <h3 className="text-foreground mt-1 truncate text-base font-bold">{name}</h3>
          <p className="text-muted-foreground mt-1 text-xs leading-relaxed">{description}</p>
        </div>
      </div>
      <div className="border-border bg-muted/20 flex items-center justify-between border-t px-5 py-2 text-xs">
        <span className="text-muted-foreground">Ready to log</span>
        <span className="text-primary font-bold">Choose serving</span>
      </div>
    </article>
  );
}

export default function Home() {
  return (
    <main className="bg-muted/10 w-full overflow-x-hidden">
      <style>{`
        @keyframes hero-float {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-8px); }
        }
        .hero-float-card { animation: hero-float 6s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) {
          .hero-float-card { animation: none; }
        }
      `}</style>

      <div className="mx-auto w-full max-w-7xl px-2 pt-4 pb-12 sm:px-4 sm:pt-6 lg:px-10 lg:pb-16">
        <Hero />

        <section id="how-it-works" className="scroll-mt-24 py-14 lg:py-20">
          <SectionHeading
            eyebrow="How it works"
            title="Three steps. No nutrition spreadsheet."
            description="Avyra keeps meal logging short enough to become part of your day, not another task you postpone."
            centered
          />
          <div className="mt-7 grid gap-4 md:grid-cols-3">
            {steps.map((step) => {
              const StepIcon = step.icon;
              return (
                <article
                  key={step.number}
                  className="border-primary/25 bg-secondary/30 rounded-2xl border p-5 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-4">
                    <span className="text-primary/30 font-mono text-5xl font-bold tracking-tighter">
                      {step.number}
                    </span>
                    <span className="bg-primary text-primary-foreground flex size-11 items-center justify-center rounded-xl">
                      <StepIcon className="size-5" aria-hidden="true" />
                    </span>
                  </div>
                  <h3 className="text-foreground mt-4 text-xl font-bold">{step.title}</h3>
                  <p className="text-muted-foreground mt-2 text-base leading-relaxed">
                    {step.description}
                  </p>
                </article>
              );
            })}
          </div>
          <div className="border-primary/20 bg-primary/5 text-primary mx-auto mt-5 flex w-fit items-center gap-2 rounded-full border px-4 py-2.5 text-sm font-bold">
            <Clock3 className="size-4" aria-hidden="true" />
            Less than 30 seconds per log
          </div>
        </section>

        <section
          id="family"
          className="border-primary/20 bg-primary/5 scroll-mt-24 overflow-hidden rounded-3xl border px-3 py-10 shadow-sm sm:px-4 lg:px-6 lg:py-14"
        >
          <div className="grid items-center gap-7 lg:grid-cols-[0.9fr_1.1fr] lg:gap-12">
            <div>
              <SectionHeading
                eyebrow="Built for real households"
                title="One account. Every profile stays personal."
                description="Keep the family together without combining everyone's nutrition data. Each person gets goals and history that belong to them."
              />
              <ul className="mt-5 space-y-4">
                {familyBenefits.map((benefit) => {
                  const BenefitIcon = benefit.icon;
                  return (
                    <li
                      key={benefit.text}
                      className="text-foreground flex items-start gap-3 text-base leading-relaxed"
                    >
                      <span className="bg-primary text-primary-foreground mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full">
                        <BenefitIcon className="size-3.5" aria-hidden="true" />
                      </span>
                      {benefit.text}
                    </li>
                  );
                })}
              </ul>
              <div className="mt-5 w-fit">
                <Marketing3DLink href="/login" variant="success" size="md" showArrow>
                  Set up your household
                </Marketing3DLink>
              </div>
            </div>
            <FamilyProfilePreview />
          </div>
        </section>

        <section id="features" className="scroll-mt-24 py-14 lg:py-20">
          <SectionHeading
            eyebrow="Everything connected"
            title="Useful tools, without the setup burden."
            description="Foods, goals, recipes, and weekly progress work together so your tracker stays practical after the first week."
          />

          <div className="mt-7 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <article className="border-primary/25 bg-card overflow-hidden rounded-3xl border p-5 shadow-sm md:col-span-2 lg:col-span-2 lg:p-7">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="max-w-lg">
                  <span className="bg-primary/10 text-primary flex size-12 items-center justify-center rounded-xl">
                    <Apple className="size-6" aria-hidden="true" />
                  </span>
                  <h3 className="text-foreground mt-4 text-2xl font-bold">
                    Curated Indonesian food database
                  </h3>
                  <p className="text-muted-foreground mt-3 text-base leading-relaxed">
                    Everyday foods are reviewed and ready to log, without relying on crowdsourced
                    nutrition guesses.
                  </p>
                </div>
                <div className="grid shrink-0 grid-cols-3 gap-2" aria-hidden="true">
                  {["/food1.jpg", "/food2.jpg", "/food3.jpg"].map((src) => (
                    <div
                      key={src}
                      className="relative size-20 overflow-hidden rounded-2xl sm:size-24"
                    >
                      <Image src={src} alt="" fill sizes="96px" className="object-cover" />
                    </div>
                  ))}
                </div>
              </div>
            </article>

            {features.map((feature) => {
              const FeatureIcon = feature.icon;
              return (
                <article
                  key={feature.title}
                  className="border-primary/20 bg-card hover:border-primary/40 rounded-3xl border p-5 shadow-sm transition-colors lg:p-7"
                >
                  <span
                    className={`${feature.tone} flex size-12 items-center justify-center rounded-xl`}
                  >
                    <FeatureIcon className="size-6" aria-hidden="true" />
                  </span>
                  <h3 className="text-foreground mt-4 text-xl font-bold">{feature.title}</h3>
                  <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
                    {feature.description}
                  </p>
                </article>
              );
            })}
          </div>
        </section>

        <section
          id="preview"
          className="border-primary/20 bg-primary/5 scroll-mt-24 rounded-3xl border px-3 py-10 shadow-sm sm:px-4 lg:px-6 lg:py-14"
        >
          <div className="grid min-w-0 items-center gap-7 lg:grid-cols-[0.65fr_1.35fr] lg:gap-12">
            <SectionHeading
              eyebrow="A calmer dashboard"
              title="See the pattern, not just the numbers."
              description="Daily progress and weekly context stay close together, helping you understand what to adjust next."
            />
            <ProductPreview />
          </div>
        </section>

        <section id="recipes" className="scroll-mt-24 py-14 lg:py-20">
          <div className="grid items-center gap-7 lg:grid-cols-[0.8fr_1.2fr] lg:gap-12">
            <SectionHeading
              eyebrow="Your kitchen, your database"
              title="Build a recipe once. Log it like any food."
              description="Avyra calculates your custom recipe and places it in the same search flow as foods from the database."
            />
            <div>
              <div className="border-primary/20 bg-card rounded-3xl border p-5 shadow-sm">
                <div className="mb-4 flex items-center gap-3">
                  <Search className="text-muted-foreground size-5" aria-hidden="true" />
                  <p className="text-muted-foreground text-sm font-medium">
                    Search results for your meal
                  </p>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <SearchResultCard
                    name="Chicken rice plate"
                    label="Food database"
                    description="Curated nutrition, ready to use."
                    image="/food2.jpg"
                  />
                  <SearchResultCard
                    name="Home salmon bowl"
                    label="Your recipe"
                    description="Calculated once and saved. Ready to log."
                    image="/food3.jpg"
                  />
                </div>
              </div>
              <div className="border-primary/20 bg-primary/5 mt-4 flex items-center gap-3 rounded-2xl border p-5">
                <span className="bg-primary text-primary-foreground flex size-7 shrink-0 items-center justify-center rounded-full">
                  <Sparkles className="size-3.5" aria-hidden="true" />
                </span>
                <p className="text-foreground text-sm leading-relaxed">
                  Same search, serving controls, and nutrition snapshot for both.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section
          id="start"
          className="bg-primary text-primary-foreground rounded-3xl px-3 py-10 sm:px-4 lg:px-6 lg:py-12"
        >
          <div className="flex flex-col items-center gap-5 text-center lg:flex-row lg:justify-between lg:text-left">
            <div className="max-w-2xl">
              <p className="text-primary-foreground/75 text-xs font-bold tracking-[0.18em] uppercase">
                Make the next meal count
              </p>
              <h2 className="mt-3 text-3xl leading-tight font-bold tracking-tight text-white sm:text-4xl">
                Better tracking starts with one honest log.
              </h2>
              <p className="mt-3 text-base leading-relaxed text-white/80">
                Build a clearer picture of what you eat, one simple meal at a time.
              </p>
            </div>
            <div className="flex shrink-0 flex-col items-center gap-3 lg:items-end">
              <Marketing3DLink href="/dashboard" variant="secondary" size="lg" showArrow>
                Start Tracking Free
              </Marketing3DLink>
              <p className="text-xs font-semibold text-white/75">Free forever</p>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
