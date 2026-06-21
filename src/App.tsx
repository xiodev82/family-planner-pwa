import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  ArrowRight,
  Bell,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Gamepad2,
  Heart,
  LayoutDashboard,
  Lightbulb,
  ListFilter,
  ListTodo,
  MoonStar,
  Plus,
  Sparkles,
  Target,
  Trash2,
  TrendingUp,
  Users
} from "lucide-react";
import {
  convertIdeaToActivity,
  createActivity,
  createFamilyMember,
  createQuickIdea,
  deleteActivity,
  fetchPlannerBundle,
  setupHousehold,
  updateActivityStatus
} from "./lib/planner-api";
import type { ActivityItem, PlannerBundle, QuickIdea, TabId } from "./lib/types";

const navigation = [
  { id: "inicio", label: "Inicio", icon: LayoutDashboard },
  { id: "actividades", label: "Actividades", icon: ListTodo },
  { id: "agenda", label: "Agenda", icon: Calendar },
  { id: "familia", label: "Familia", icon: Users },
  { id: "juegos", label: "Juegos", icon: Gamepad2 },
  { id: "ideas", label: "Ideas", icon: Lightbulb },
  { id: "objetivos", label: "Objetivos", icon: Target },
  { id: "estadisticas", label: "Stats", icon: TrendingUp }
] as const;

const weekBlocks = [
  { day: "Lun", used: 6, free: 3 },
  { day: "Mar", used: 4, free: 5 },
  { day: "Mié", used: 7, free: 2 },
  { day: "Jue", used: 5, free: 4 },
  { day: "Vie", used: 3, free: 6 },
  { day: "Sáb", used: 2, free: 7 },
  { day: "Dom", used: 1, free: 8 }
];

const games = [
  { name: "Dibujos Exprés", detail: "Palabra aleatoria + temporizador de 60s", tone: "Creativo" },
  { name: "Mímicas", detail: "Equipos, rondas cortas y marcador automático", tone: "Activa" },
  { name: "Trivia", detail: "Cultura, películas, música y familia", tone: "Mental" },
  { name: "Ruleta", detail: "Actividad sorpresa para romper la rutina", tone: "Casual" }
];

type ActivityFilter = "todos" | ActivityItem["status"];

function App() {
  const [currentTab, setCurrentTab] = useState<TabId>("inicio");
  const [bundle, setBundle] = useState<PlannerBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [activityFilter, setActivityFilter] = useState<ActivityFilter>("todos");
  const [selectedOwner, setSelectedOwner] = useState("Todos");
  const [activityForm, setActivityForm] = useState({
    title: "",
    activityType: "Tarea",
    ownerName: "Laura",
    timeLabel: "18:00 - 18:30",
    status: "Pendiente" as ActivityItem["status"]
  });
  const [ideaText, setIdeaText] = useState("");
  const [setupForm, setSetupForm] = useState({
    householdName: "",
    memberName: "",
    memberRole: "Mamá",
    color: "bg-sky-400"
  });
  const [memberForm, setMemberForm] = useState({
    name: "",
    role: "Hijo",
    color: "bg-emerald-400"
  });

  async function loadBundle() {
    setLoading(true);
    setError(null);
    try {
      const next = await fetchPlannerBundle();
      setBundle(next);
      if (next.familyMembers.length > 0 && selectedOwner === "Todos") {
        setActivityForm((current) => ({ ...current, ownerName: next.familyMembers[0]?.name ?? current.ownerName }));
      }
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "No se pudo cargar la app.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadBundle();
  }, []);

  const filteredActivities = useMemo(() => {
    const activities = bundle?.activities ?? [];
    return activities.filter((item) => {
      const matchesStatus = activityFilter === "todos" || item.status === activityFilter;
      const matchesOwner = selectedOwner === "Todos" || item.owner_name === selectedOwner;
      return matchesStatus && matchesOwner;
    });
  }, [activityFilter, bundle?.activities, selectedOwner]);

  const stats = useMemo(() => {
    const activities = bundle?.activities ?? [];
    const goals = bundle?.goals ?? [];
    const completed = activities.filter((item) => item.status === "Listo").length;
    const pending = activities.filter((item) => item.status !== "Listo").length;
    const funMinutes = activities
      .filter((item) => item.activity_type.toLowerCase().includes("divers"))
      .reduce((sum, item) => sum + item.duration_minutes, 0);
    const totalMinutes = activities.reduce((sum, item) => sum + item.duration_minutes, 0);
    const goalAverage = goals.length
      ? Math.round(goals.reduce((sum, item) => sum + item.progress, 0) / goals.length)
      : 0;
    const nextActivity = activities.find((item) => item.status !== "Listo") ?? activities[0] ?? null;

    return { completed, pending, funMinutes, totalMinutes, goalAverage, nextActivity };
  }, [bundle]);

  const needsOnboarding = !loading && !!bundle && bundle.familyMembers.length === 0;

  async function runAction(action: () => Promise<void>, fallbackMessage: string) {
    setSaving(true);
    setError(null);
    try {
      await action();
      await loadBundle();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : fallbackMessage);
    } finally {
      setSaving(false);
    }
  }

  async function handleCreateActivity(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!bundle || !activityForm.title.trim()) return;

    await runAction(
      async () => {
        await createActivity({
          householdId: bundle.household.id,
          title: activityForm.title.trim(),
          activityType: activityForm.activityType,
          ownerName: activityForm.ownerName,
          timeLabel: activityForm.timeLabel,
          status: activityForm.status
        });
        setActivityForm((current) => ({ ...current, title: "", timeLabel: "18:00 - 18:30", status: "Pendiente" }));
      },
      "No se pudo guardar la actividad."
    );
  }

  async function handleCreateIdea(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!bundle || !ideaText.trim()) return;

    await runAction(
      async () => {
        await createQuickIdea({ householdId: bundle.household.id, content: ideaText.trim() });
        setIdeaText("");
      },
      "No se pudo guardar la idea."
    );
  }

  async function handleSetupHousehold(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!setupForm.householdName.trim() || !setupForm.memberName.trim()) return;

    await runAction(
      async () => {
        const household = await setupHousehold({
          householdId: bundle?.household.id,
          householdName: setupForm.householdName.trim(),
          memberName: setupForm.memberName.trim(),
          memberRole: setupForm.memberRole,
          color: setupForm.color
        });
        setSetupForm({
          householdName: household.name,
          memberName: "",
          memberRole: "Mamá",
          color: "bg-sky-400"
        });
      },
      "No se pudo crear la configuración inicial."
    );
  }

  async function handleAddMember(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!bundle || !memberForm.name.trim()) return;

    await runAction(
      async () => {
        await createFamilyMember({
          householdId: bundle.household.id,
          name: memberForm.name.trim(),
          role: memberForm.role,
          color: memberForm.color,
          sortOrder: bundle.familyMembers.length + 1
        });
        setMemberForm({
          name: "",
          role: "Hijo",
          color: "bg-emerald-400"
        });
      },
      "No se pudo agregar el integrante."
    );
  }

  return (
    <div className="min-h-screen bg-[var(--color-cream)] text-[var(--color-ink)]">
      <div className="mx-auto flex min-h-screen max-w-7xl flex-col lg:flex-row">
        <aside className="border-b border-[var(--color-line)] bg-white/80 p-5 backdrop-blur lg:min-h-screen lg:w-72 lg:border-r lg:border-b-0">
          <div className="mb-8 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--color-ink)] text-sm font-semibold text-white">
              FF
            </div>
            <div>
              <p className="text-sm uppercase tracking-[0.24em] text-[var(--color-muted)]">Familia Flow</p>
              <h1 className="text-xl font-semibold">{bundle?.household.name ?? "Tu ritmo diario"}</h1>
            </div>
          </div>

          <nav className="grid grid-cols-2 gap-2 lg:grid-cols-1">
            {navigation.map(({ id, label, icon: Icon }) => {
              const active = id === currentTab;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setCurrentTab(id)}
                  className={`flex items-center gap-3 rounded-2xl px-4 py-3 text-left transition ${
                    active
                      ? "bg-[var(--color-ink)] text-white shadow-lg shadow-black/10"
                      : "bg-[var(--color-sand)] text-[var(--color-ink)] hover:bg-white"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span className="text-sm font-medium">{label}</span>
                </button>
              );
            })}
          </nav>

          <div className="mt-8 rounded-[28px] bg-[var(--color-accent)] p-5 text-[var(--color-ink)]">
            <p className="mb-2 text-xs uppercase tracking-[0.24em]">Sugerencia inteligente</p>
            <h2 className="mb-2 text-lg font-semibold">
              {stats.nextActivity ? `Sigue con: ${stats.nextActivity.title}` : "Tienes margen para descansar"}
            </h2>
            <p className="text-sm text-[var(--color-ink-soft)]">
              {stats.pending > 3
                ? "Hay carga pendiente. Conviene cerrar una tarea corta antes de abrir otra."
                : "Tu carga está equilibrada. Buen momento para una actividad familiar ligera."}
            </p>
          </div>
        </aside>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          {error ? (
            <div className="mb-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          ) : null}

          {loading || !bundle ? (
            <LoadingState />
          ) : needsOnboarding ? (
            <OnboardingScreen
              bundle={bundle}
              saving={saving}
              setupForm={setupForm}
              setSetupForm={setSetupForm}
              onSetup={handleSetupHousehold}
              memberForm={memberForm}
              setMemberForm={setMemberForm}
              onAddMember={handleAddMember}
            />
          ) : (
            <AppContent
              currentTab={currentTab}
              bundle={bundle}
              saving={saving}
              stats={stats}
              filteredActivities={filteredActivities}
              activityFilter={activityFilter}
              setActivityFilter={setActivityFilter}
              selectedOwner={selectedOwner}
              setSelectedOwner={setSelectedOwner}
              activityForm={activityForm}
              setActivityForm={setActivityForm}
              handleCreateActivity={handleCreateActivity}
              ideaText={ideaText}
              setIdeaText={setIdeaText}
              handleCreateIdea={handleCreateIdea}
              onStatusChange={(activityId, status) =>
                runAction(() => updateActivityStatus({ activityId, status }), "No se pudo actualizar la actividad.")
              }
              onDeleteActivity={(activityId) =>
                runAction(() => deleteActivity(activityId), "No se pudo eliminar la actividad.")
              }
              onConvertIdea={(idea) =>
                runAction(
                  () =>
                    convertIdeaToActivity({
                      ideaId: idea.id,
                      householdId: bundle.household.id,
                      content: idea.content
                    }),
                  "No se pudo convertir la idea."
                )
              }
            />
          )}
        </main>
      </div>
    </div>
  );
}

function OnboardingScreen(props: {
  bundle: PlannerBundle;
  saving: boolean;
  setupForm: {
    householdName: string;
    memberName: string;
    memberRole: string;
    color: string;
  };
  setSetupForm: React.Dispatch<
    React.SetStateAction<{
      householdName: string;
      memberName: string;
      memberRole: string;
      color: string;
    }>
  >;
  onSetup: (event: React.FormEvent<HTMLFormElement>) => Promise<void>;
  memberForm: {
    name: string;
    role: string;
    color: string;
  };
  setMemberForm: React.Dispatch<
    React.SetStateAction<{
      name: string;
      role: string;
      color: string;
    }>
  >;
  onAddMember: (event: React.FormEvent<HTMLFormElement>) => Promise<void>;
}) {
  const {
    bundle,
    saving,
    setupForm,
    setSetupForm,
    onSetup,
    memberForm,
    setMemberForm,
    onAddMember
  } = props;

  const hasRealHousehold = bundle.household.name !== "Mi hogar";

  if (!hasRealHousehold) {
    return (
      <section className="mx-auto max-w-3xl space-y-6">
        <div className="rounded-[32px] bg-[var(--color-ink)] p-8 text-white">
          <p className="mb-3 flex items-center gap-2 text-sm text-white/70">
            <Sparkles className="h-4 w-4" />
            Primer inicio
          </p>
          <h2 className="text-3xl font-semibold">Vamos a crear tu hogar y tu perfil inicial.</h2>
          <p className="mt-3 max-w-2xl text-sm text-white/70">
            No hace falta configurar todo ahora. Solo tu hogar y tu nombre para arrancar bien.
          </p>
        </div>

        <SoftPanel title="Configuración inicial" icon={<Users className="h-4 w-4" />}>
          <form className="space-y-4" onSubmit={onSetup}>
            <Input
              value={setupForm.householdName}
              onChange={(value) => setSetupForm((current) => ({ ...current, householdName: value }))}
              placeholder="Nombre del hogar o familia"
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                value={setupForm.memberName}
                onChange={(value) => setSetupForm((current) => ({ ...current, memberName: value }))}
                placeholder="Tu nombre o apodo"
              />
              <select
                value={setupForm.memberRole}
                onChange={(event) => setSetupForm((current) => ({ ...current, memberRole: event.target.value }))}
                className="rounded-2xl border border-[var(--color-line)] bg-[var(--color-sand)] px-4 py-3 outline-none"
              >
                <option>Mamá</option>
                <option>Papá</option>
                <option>Hijo</option>
                <option>Hija</option>
                <option>Tutor</option>
                <option>Otro</option>
              </select>
            </div>
            <select
              value={setupForm.color}
              onChange={(event) => setSetupForm((current) => ({ ...current, color: event.target.value }))}
              className="rounded-2xl border border-[var(--color-line)] bg-[var(--color-sand)] px-4 py-3 outline-none"
            >
              <option value="bg-sky-400">Azul</option>
              <option value="bg-rose-400">Rosa</option>
              <option value="bg-amber-400">Ámbar</option>
              <option value="bg-emerald-400">Verde</option>
            </select>
            <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-full bg-[var(--color-ink)] px-5 py-3 text-sm font-medium text-white disabled:opacity-60">
              {saving ? "Creando..." : "Crear mi hogar"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </SoftPanel>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-4xl space-y-6">
      <div className="rounded-[32px] bg-white p-8 shadow-sm shadow-black/5">
        <p className="text-sm uppercase tracking-[0.24em] text-[var(--color-muted)]">Siguiente paso</p>
        <h2 className="mt-2 text-3xl font-semibold">Agrega los integrantes de tu familia.</h2>
        <p className="mt-3 text-sm text-[var(--color-muted)]">
          Puedes agregar uno ahora y continuar. No hace falta completar todo de una vez.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
        <SoftPanel title="Nuevo integrante" icon={<Plus className="h-4 w-4" />}>
          <form className="space-y-4" onSubmit={onAddMember}>
            <Input
              value={memberForm.name}
              onChange={(value) => setMemberForm((current) => ({ ...current, name: value }))}
              placeholder="Nombre del integrante"
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <select
                value={memberForm.role}
                onChange={(event) => setMemberForm((current) => ({ ...current, role: event.target.value }))}
                className="rounded-2xl border border-[var(--color-line)] bg-[var(--color-sand)] px-4 py-3 outline-none"
              >
                <option>Hijo</option>
                <option>Hija</option>
                <option>Mamá</option>
                <option>Papá</option>
                <option>Abuela</option>
                <option>Abuelo</option>
                <option>Otro</option>
              </select>
              <select
                value={memberForm.color}
                onChange={(event) => setMemberForm((current) => ({ ...current, color: event.target.value }))}
                className="rounded-2xl border border-[var(--color-line)] bg-[var(--color-sand)] px-4 py-3 outline-none"
              >
                <option value="bg-emerald-400">Verde</option>
                <option value="bg-sky-400">Azul</option>
                <option value="bg-rose-400">Rosa</option>
                <option value="bg-amber-400">Ámbar</option>
              </select>
            </div>
            <button type="submit" disabled={saving} className="rounded-full bg-[var(--color-ink)] px-5 py-3 text-sm font-medium text-white disabled:opacity-60">
              {saving ? "Guardando..." : "Agregar integrante"}
            </button>
          </form>
        </SoftPanel>

        <SoftPanel title="Integrantes actuales" icon={<Users className="h-4 w-4" />}>
          <div className="space-y-3">
            {bundle.familyMembers.map((member) => (
              <div key={member.id} className="flex items-center gap-3 rounded-2xl bg-[var(--color-sand)] px-4 py-3">
                <div className={`flex h-10 w-10 items-center justify-center rounded-full ${member.color} text-sm font-semibold text-white`}>
                  {member.avatar}
                </div>
                <div>
                  <p className="font-medium">{member.name}</p>
                  <p className="text-xs text-[var(--color-muted)]">{member.role}</p>
                </div>
              </div>
            ))}
          </div>
          <p className="mt-4 text-sm text-[var(--color-muted)]">
            Cuando tengas al menos una persona además de ti, ya podrás empezar a organizar mejor la familia.
          </p>
        </SoftPanel>
      </div>
    </section>
  );
}

function AppContent(props: {
  currentTab: TabId;
  bundle: PlannerBundle;
  saving: boolean;
  stats: {
    completed: number;
    pending: number;
    funMinutes: number;
    totalMinutes: number;
    goalAverage: number;
    nextActivity: ActivityItem | null;
  };
  filteredActivities: ActivityItem[];
  activityFilter: ActivityFilter;
  setActivityFilter: React.Dispatch<React.SetStateAction<ActivityFilter>>;
  selectedOwner: string;
  setSelectedOwner: React.Dispatch<React.SetStateAction<string>>;
  activityForm: {
    title: string;
    activityType: string;
    ownerName: string;
    timeLabel: string;
    status: ActivityItem["status"];
  };
  setActivityForm: React.Dispatch<
    React.SetStateAction<{
      title: string;
      activityType: string;
      ownerName: string;
      timeLabel: string;
      status: ActivityItem["status"];
    }>
  >;
  handleCreateActivity: (event: React.FormEvent<HTMLFormElement>) => Promise<void>;
  ideaText: string;
  setIdeaText: React.Dispatch<React.SetStateAction<string>>;
  handleCreateIdea: (event: React.FormEvent<HTMLFormElement>) => Promise<void>;
  onStatusChange: (activityId: string, status: ActivityItem["status"]) => void;
  onDeleteActivity: (activityId: string) => void;
  onConvertIdea: (idea: QuickIdea) => void;
}) {
  const {
    currentTab,
    bundle,
    saving,
    stats,
    filteredActivities,
    activityFilter,
    setActivityFilter,
    selectedOwner,
    setSelectedOwner,
    activityForm,
    setActivityForm,
    handleCreateActivity,
    ideaText,
    setIdeaText,
    handleCreateIdea,
    onStatusChange,
    onDeleteActivity,
    onConvertIdea
  } = props;

  const ownerOptions = ["Todos", ...bundle.familyMembers.map((member) => member.name), "Compartido", "Familia"];

  if (currentTab === "inicio") {
    return (
      <>
        <section className="mb-6 grid gap-4 xl:grid-cols-[1.4fr_1fr]">
          <div className="overflow-hidden rounded-[32px] bg-[var(--color-ink)] p-6 text-white sm:p-8">
            <div className="mb-10 flex items-start justify-between gap-4">
              <div>
                <p className="mb-2 flex items-center gap-2 text-sm text-white/70">
                  <Sparkles className="h-4 w-4" />
                  Buenos días, {bundle.familyMembers[0]?.name ?? "familia"}
                </p>
                <h2 className="max-w-xl text-3xl font-semibold leading-tight sm:text-4xl">
                  Tu casa tiene orden, pero todavía hay margen para simplificar el día.
                </h2>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/10 p-3">
                <Bell className="h-5 w-5" />
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-3">
              <MetricCard icon={<CheckCircle2 className="h-4 w-4" />} label="Completadas" value={String(stats.completed)} detail={`${stats.pending} siguen abiertas`} />
              <MetricCard icon={<Clock3 className="h-4 w-4" />} label="Tiempo cargado" value={`${Math.round(stats.totalMinutes / 60)}h`} detail={`${stats.funMinutes} min de diversión`} />
              <MetricCard icon={<Target className="h-4 w-4" />} label="Objetivos" value={`${stats.goalAverage}%`} detail="Promedio actual del hogar" />
            </div>
          </div>

          <div className="grid gap-4">
            <SoftPanel title="Próxima actividad" icon={<Calendar className="h-4 w-4" />}>
              {stats.nextActivity ? (
                <>
                  <p className="text-lg font-semibold">{stats.nextActivity.title}</p>
                  <p className="mt-1 text-sm text-[var(--color-muted)]">
                    {stats.nextActivity.time_label} · {stats.nextActivity.owner_name}
                  </p>
                </>
              ) : (
                <EmptyState text="No tienes actividades pendientes." />
              )}
            </SoftPanel>
            <SoftPanel title="Momento familiar sugerido" icon={<MoonStar className="h-4 w-4" />}>
              <p className="text-lg font-semibold">{stats.pending > 3 ? "Pausa breve juntos" : "Trivia corta en casa"}</p>
              <p className="mt-1 text-sm text-[var(--color-muted)]">
                {stats.pending > 3
                  ? "Hay carga acumulada. Una pausa de 15 minutos puede resetear la energía."
                  : "La agenda está liviana. Es buen momento para una actividad social simple."}
              </p>
            </SoftPanel>
          </div>
        </section>

        <section className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="space-y-4">
            <PanelHeader title="Lo importante de hoy" subtitle="Menos decoración estática, más foco operacional." />
            <div className="grid gap-3">
              {filteredActivities.slice(0, 4).map((item) => (
                <ActivityCard
                  key={item.id}
                  item={item}
                  onStatusChange={onStatusChange}
                  onDelete={onDeleteActivity}
                  saving={saving}
                />
              ))}
              {filteredActivities.length === 0 ? <EmptyState text="No hay actividades para este filtro." /> : null}
            </div>
          </div>

          <div className="space-y-4">
            <SoftPanel title="Familia activa" icon={<Users className="h-4 w-4" />}>
              <div className="space-y-3">
                {bundle.familyMembers.map((member) => (
                  <div key={member.id} className="flex items-center justify-between rounded-2xl bg-[var(--color-sand)] px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className={`flex h-10 w-10 items-center justify-center rounded-full ${member.color} text-sm font-semibold text-white`}>
                        {member.avatar}
                      </div>
                      <div>
                        <p className="font-medium">{member.name}</p>
                        <p className="text-xs text-[var(--color-muted)]">{member.role}</p>
                      </div>
                    </div>
                    <p className="text-sm text-[var(--color-ink-soft)]">{member.next_activity ?? "Sin siguiente actividad"}</p>
                  </div>
                ))}
              </div>
            </SoftPanel>

            <SoftPanel title="Ideas por aterrizar" icon={<Lightbulb className="h-4 w-4" />}>
              <div className="space-y-3">
                {bundle.ideas.slice(0, 3).map((idea) => (
                  <button
                    key={idea.id}
                    type="button"
                    onClick={() => onConvertIdea(idea)}
                    disabled={saving || idea.converted}
                    className="flex w-full items-center justify-between rounded-2xl bg-[var(--color-sand)] px-4 py-3 text-left text-sm disabled:opacity-60"
                  >
                    <span>{idea.content}</span>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                ))}
                {bundle.ideas.length === 0 ? <EmptyState text="No hay ideas guardadas." /> : null}
              </div>
            </SoftPanel>
          </div>
        </section>
      </>
    );
  }

  if (currentTab === "actividades") {
    return (
      <ModuleLayout title="Actividades" subtitle="Alta, filtros y acciones directas.">
        <div className="grid gap-4 xl:grid-cols-[0.9fr_1.1fr]">
          <SoftPanel title="Nueva actividad" icon={<Plus className="h-4 w-4" />}>
            <form className="space-y-3" onSubmit={handleCreateActivity}>
              <Input value={activityForm.title} onChange={(value) => setActivityForm((current) => ({ ...current, title: value }))} placeholder="Título de la actividad" />
              <div className="grid gap-3 sm:grid-cols-2">
                <Input value={activityForm.activityType} onChange={(value) => setActivityForm((current) => ({ ...current, activityType: value }))} placeholder="Tipo" />
                <select
                  value={activityForm.ownerName}
                  onChange={(event) => setActivityForm((current) => ({ ...current, ownerName: event.target.value }))}
                  className="rounded-2xl border border-[var(--color-line)] bg-[var(--color-sand)] px-4 py-3 outline-none"
                >
                  {ownerOptions.filter((name) => name !== "Todos").map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Input value={activityForm.timeLabel} onChange={(value) => setActivityForm((current) => ({ ...current, timeLabel: value }))} placeholder="Horario" />
                <select
                  value={activityForm.status}
                  onChange={(event) =>
                    setActivityForm((current) => ({
                      ...current,
                      status: event.target.value as ActivityItem["status"]
                    }))
                  }
                  className="rounded-2xl border border-[var(--color-line)] bg-[var(--color-sand)] px-4 py-3 outline-none"
                >
                  <option>Pendiente</option>
                  <option>En curso</option>
                  <option>Listo</option>
                </select>
              </div>
              <button type="submit" disabled={saving} className="rounded-full bg-[var(--color-ink)] px-5 py-3 text-sm font-medium text-white disabled:opacity-60">
                {saving ? "Guardando..." : "Guardar actividad"}
              </button>
            </form>
          </SoftPanel>

          <SoftPanel title="Listado actual" icon={<ListFilter className="h-4 w-4" />}>
            <div className="mb-4 grid gap-3 sm:grid-cols-2">
              <select
                value={activityFilter}
                onChange={(event) => setActivityFilter(event.target.value as ActivityFilter)}
                className="rounded-2xl border border-[var(--color-line)] bg-[var(--color-sand)] px-4 py-3 outline-none"
              >
                <option value="todos">Todos los estados</option>
                <option value="Pendiente">Pendiente</option>
                <option value="En curso">En curso</option>
                <option value="Listo">Listo</option>
              </select>
              <select
                value={selectedOwner}
                onChange={(event) => setSelectedOwner(event.target.value)}
                className="rounded-2xl border border-[var(--color-line)] bg-[var(--color-sand)] px-4 py-3 outline-none"
              >
                {ownerOptions.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-3">
              {filteredActivities.map((item) => (
                <ActivityCard
                  key={item.id}
                  item={item}
                  compact
                  onStatusChange={onStatusChange}
                  onDelete={onDeleteActivity}
                  saving={saving}
                />
              ))}
              {filteredActivities.length === 0 ? <EmptyState text="No hay actividades con ese filtro." /> : null}
            </div>
          </SoftPanel>
        </div>
      </ModuleLayout>
    );
  }

  if (currentTab === "agenda") {
    return (
      <ModuleLayout title="Agenda" subtitle="Bloques simples ordenados por lo que de verdad hay cargado.">
        <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
          <SoftPanel title="Hoy" icon={<Calendar className="h-4 w-4" />}>
            <div className="space-y-3">
              {filteredActivities.map((item) => (
                <div key={item.id} className="flex gap-4 rounded-2xl border border-[var(--color-line)] p-4">
                  <div className="min-w-24 text-sm font-medium text-[var(--color-muted)]">{item.time_label}</div>
                  <div className="flex-1">
                    <p className="font-semibold">{item.title}</p>
                    <p className="text-sm text-[var(--color-muted)]">
                      {item.activity_type} · {item.owner_name} · {item.status}
                    </p>
                  </div>
                </div>
              ))}
              {filteredActivities.length === 0 ? <EmptyState text="No hay actividades para mostrar en agenda." /> : null}
            </div>
          </SoftPanel>
          <SoftPanel title="Semana" icon={<Clock3 className="h-4 w-4" />}>
            <div className="space-y-4">
              {weekBlocks.map((block) => (
                <div key={block.day}>
                  <div className="mb-2 flex justify-between text-sm">
                    <span className="font-medium">{block.day}</span>
                    <span className="text-[var(--color-muted)]">{block.free}h libres</span>
                  </div>
                  <div className="flex h-10 overflow-hidden rounded-2xl bg-[var(--color-sand)]">
                    <div className="flex items-center bg-[var(--color-ink)] px-3 text-xs text-white" style={{ width: `${(block.used / 9) * 100}%` }}>
                      {block.used}h
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </SoftPanel>
        </div>
      </ModuleLayout>
    );
  }

  if (currentTab === "familia") {
    return (
      <ModuleLayout title="Familia" subtitle="Visibilidad simple de quién lleva qué y qué viene después.">
        <div className="grid gap-4 xl:grid-cols-2">
          <SoftPanel title="Integrantes" icon={<Users className="h-4 w-4" />}>
            <div className="space-y-3">
              {bundle.familyMembers.map((member) => (
                <div key={member.id} className="flex items-center justify-between rounded-2xl bg-[var(--color-sand)] p-4">
                  <div className="flex items-center gap-3">
                    <div className={`flex h-12 w-12 items-center justify-center rounded-full ${member.color} font-semibold text-white`}>
                      {member.avatar}
                    </div>
                    <div>
                      <p className="font-semibold">{member.name}</p>
                      <p className="text-sm text-[var(--color-muted)]">{member.role}</p>
                    </div>
                  </div>
                  <p className="text-sm text-[var(--color-ink-soft)]">{member.next_activity ?? "Sin siguiente actividad"}</p>
                </div>
              ))}
            </div>
          </SoftPanel>
          <SoftPanel title="Carga del hogar" icon={<Heart className="h-4 w-4" />}>
            <div className="space-y-3">
              <SummaryRow label="Pendientes" value={String(stats.pending)} />
              <SummaryRow label="Completadas" value={String(stats.completed)} />
              <SummaryRow label="Objetivos promedio" value={`${stats.goalAverage}%`} />
            </div>
          </SoftPanel>
        </div>
      </ModuleLayout>
    );
  }

  if (currentTab === "juegos") {
    return (
      <ModuleLayout title="Juegos familiares" subtitle="Sigue siendo un módulo ligero, pero más claro y accionable.">
        <div className="grid gap-4 xl:grid-cols-2">
          {games.map((game) => (
            <SoftPanel key={game.name} title={game.name} icon={<Gamepad2 className="h-4 w-4" />}>
              <p className="text-sm text-[var(--color-muted)]">{game.detail}</p>
              <div className="mt-4 flex items-center justify-between">
                <span className="rounded-full bg-[var(--color-accent)] px-3 py-1 text-xs font-medium">{game.tone}</span>
                <button type="button" className="rounded-full bg-[var(--color-ink)] px-4 py-2 text-sm font-medium text-white">
                  Iniciar
                </button>
              </div>
            </SoftPanel>
          ))}
        </div>
      </ModuleLayout>
    );
  }

  if (currentTab === "ideas") {
    return (
      <ModuleLayout title="Ideas rápidas" subtitle="Captura y conversión a actividad sin salir del flujo.">
        <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
          <SoftPanel title="Nueva idea" icon={<Lightbulb className="h-4 w-4" />}>
            <form className="space-y-3" onSubmit={handleCreateIdea}>
              <textarea
                value={ideaText}
                onChange={(event) => setIdeaText(event.target.value)}
                placeholder="Escribe una idea para convertirla después en actividad..."
                className="min-h-32 w-full rounded-3xl border border-[var(--color-line)] bg-[var(--color-sand)] px-4 py-4 outline-none"
              />
              <button type="submit" disabled={saving} className="rounded-full bg-[var(--color-ink)] px-5 py-3 text-sm font-medium text-white disabled:opacity-60">
                {saving ? "Guardando..." : "Guardar idea"}
              </button>
            </form>
          </SoftPanel>
          <SoftPanel title="Ideas guardadas" icon={<Sparkles className="h-4 w-4" />}>
            <div className="space-y-3">
              {bundle.ideas.map((idea) => (
                <IdeaCard key={idea.id} idea={idea} onConvert={() => onConvertIdea(idea)} saving={saving} />
              ))}
              {bundle.ideas.length === 0 ? <EmptyState text="Todavía no guardaste ideas." /> : null}
            </div>
          </SoftPanel>
        </div>
      </ModuleLayout>
    );
  }

  if (currentTab === "objetivos") {
    return (
      <ModuleLayout title="Objetivos" subtitle="Lectura limpia del avance real.">
        <div className="grid gap-4 md:grid-cols-3">
          {bundle.goals.map((goal) => (
            <SoftPanel key={goal.id} title={goal.title} icon={<Target className="h-4 w-4" />}>
              <p className="text-3xl font-semibold">{goal.progress}%</p>
              <p className="mt-1 text-sm text-[var(--color-muted)]">{goal.detail}</p>
              <div className="mt-4 h-3 rounded-full bg-[var(--color-sand)]">
                <div className="h-3 rounded-full bg-[var(--color-ink)]" style={{ width: `${goal.progress}%` }} />
              </div>
            </SoftPanel>
          ))}
        </div>
      </ModuleLayout>
    );
  }

  return (
    <ModuleLayout title="Estadísticas" subtitle="Menos vanity metrics, más lectura del estado actual.">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <SoftPanel title="Completadas" icon={<TrendingUp className="h-4 w-4" />}>
          <p className="text-3xl font-semibold">{stats.completed}</p>
        </SoftPanel>
        <SoftPanel title="Pendientes" icon={<ListTodo className="h-4 w-4" />}>
          <p className="text-3xl font-semibold">{stats.pending}</p>
        </SoftPanel>
        <SoftPanel title="Tiempo total" icon={<Clock3 className="h-4 w-4" />}>
          <p className="text-3xl font-semibold">{Math.round(stats.totalMinutes / 60)}h</p>
        </SoftPanel>
        <SoftPanel title="Diversión" icon={<Gamepad2 className="h-4 w-4" />}>
          <p className="text-3xl font-semibold">{stats.funMinutes}m</p>
        </SoftPanel>
      </div>
    </ModuleLayout>
  );
}

function ActivityCard({
  item,
  compact = false,
  onStatusChange,
  onDelete,
  saving
}: {
  item: ActivityItem;
  compact?: boolean;
  onStatusChange: (activityId: string, status: ActivityItem["status"]) => void;
  onDelete: (activityId: string) => void;
  saving: boolean;
}) {
  const nextStatus: ActivityItem["status"] =
    item.status === "Pendiente" ? "En curso" : item.status === "En curso" ? "Listo" : "Pendiente";

  return (
    <article className="rounded-[28px] border border-[var(--color-line)] bg-white p-4 shadow-sm shadow-black/5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <span className={`rounded-full px-3 py-1 text-xs font-medium ${item.color_class}`}>{item.activity_type}</span>
            <span className="rounded-full bg-[var(--color-sand)] px-3 py-1 text-xs text-[var(--color-muted)]">
              Energía {item.energy_level}
            </span>
          </div>
          <h3 className={`${compact ? "text-base" : "text-lg"} font-semibold`}>{item.title}</h3>
          <p className="mt-1 text-sm text-[var(--color-muted)]">
            {item.time_label} · Responsable: {item.owner_name}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-[var(--color-ink)] px-3 py-1 text-xs font-medium text-white">{item.status}</span>
          <button
            type="button"
            disabled={saving}
            onClick={() => onStatusChange(item.id, nextStatus)}
            className="rounded-full border border-[var(--color-line)] px-3 py-2 text-xs font-medium disabled:opacity-60"
          >
            Pasar a {nextStatus}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => onDelete(item.id)}
            className="rounded-full border border-rose-200 px-3 py-2 text-xs font-medium text-rose-700 disabled:opacity-60"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </article>
  );
}

function IdeaCard({
  idea,
  onConvert,
  saving
}: {
  idea: QuickIdea;
  onConvert: () => void;
  saving: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--color-line)] p-4">
      <div>
        <p className="text-sm">{idea.content}</p>
        <p className="mt-1 text-xs text-[var(--color-muted)]">{idea.converted ? "Ya convertida" : "Pendiente de convertir"}</p>
      </div>
      <button
        type="button"
        onClick={onConvert}
        disabled={saving || idea.converted}
        className="rounded-full bg-[var(--color-ink)] px-3 py-2 text-xs font-medium text-white disabled:opacity-60"
      >
        Convertir
      </button>
    </div>
  );
}

function LoadingState() {
  return (
    <div className="grid gap-4">
      <div className="h-48 animate-pulse rounded-[32px] bg-white" />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="h-64 animate-pulse rounded-[32px] bg-white" />
        <div className="h-64 animate-pulse rounded-[32px] bg-white" />
      </div>
    </div>
  );
}

function MetricCard({
  icon,
  label,
  value,
  detail
}: {
  icon: ReactNode;
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <div className="rounded-[24px] border border-white/10 bg-white/8 p-4">
      <div className="mb-4 inline-flex rounded-full border border-white/10 bg-white/10 p-2">{icon}</div>
      <p className="text-sm text-white/70">{label}</p>
      <p className="mt-1 text-2xl font-semibold">{value}</p>
      <p className="mt-1 text-sm text-white/60">{detail}</p>
    </div>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between rounded-2xl bg-[var(--color-sand)] px-4 py-3">
      <span className="text-sm text-[var(--color-muted)]">{label}</span>
      <span className="font-semibold">{value}</span>
    </div>
  );
}

function PanelHeader({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
      <div>
        <h2 className="text-2xl font-semibold">{title}</h2>
        <p className="text-sm text-[var(--color-muted)]">{subtitle}</p>
      </div>
    </div>
  );
}

function ModuleLayout({
  title,
  subtitle,
  children
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-5">
      <PanelHeader title={title} subtitle={subtitle} />
      {children}
    </section>
  );
}

function SoftPanel({
  title,
  icon,
  children
}: {
  title: string;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <article className="rounded-[28px] border border-[var(--color-line)] bg-white p-5 shadow-sm shadow-black/5">
      <div className="mb-4 flex items-center gap-3">
        <div className="rounded-full bg-[var(--color-sand)] p-2 text-[var(--color-ink)]">{icon}</div>
        <h3 className="font-semibold">{title}</h3>
      </div>
      {children}
    </article>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-[var(--color-line)] bg-[var(--color-sand)]/60 px-4 py-6 text-sm text-[var(--color-muted)]">
      {text}
    </div>
  );
}

function Input({
  value,
  onChange,
  placeholder
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  return (
    <input
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      className="w-full rounded-2xl border border-[var(--color-line)] bg-[var(--color-sand)] px-4 py-3 outline-none"
    />
  );
}

export default App;
