import { demoBundle } from "./demo-data";
import { supabase } from "./supabase";
import type { ActivityItem, PlannerBundle, QuickIdea } from "./types";

const householdSlug = import.meta.env.VITE_DEFAULT_HOUSEHOLD_SLUG ?? "hogar-demo";

export async function fetchPlannerBundle(): Promise<PlannerBundle> {
  if (!supabase) {
    return demoBundle;
  }

  let { data: household, error: householdError } = await supabase
    .from("households")
    .select("id, slug, name")
    .eq("slug", householdSlug)
    .single();

  if (householdError && householdError.code !== "PGRST116") {
    throw new Error("No se pudo cargar el hogar principal en Supabase.");
  }

  if (!household) {
    const { data: createdHousehold, error: createHouseholdError } = await supabase
      .from("households")
      .insert({
        slug: householdSlug,
        name: "Mi hogar"
      })
      .select("id, slug, name")
      .single();

    if (createHouseholdError || !createdHousehold) {
      throw new Error("No se pudo crear el hogar principal en Supabase.");
    }

    household = createdHousehold;
  }

  const householdId = household.id;

  const [activitiesRes, familyMembersRes, ideasRes, goalsRes] = await Promise.all([
    supabase
      .from("activities")
      .select("*")
      .eq("household_id", householdId)
      .order("scheduled_date", { ascending: true })
      .order("created_at", { ascending: true }),
    supabase
      .from("family_members")
      .select("*")
      .eq("household_id", householdId)
      .order("sort_order", { ascending: true }),
    supabase
      .from("quick_ideas")
      .select("*")
      .eq("household_id", householdId)
      .order("created_at", { ascending: false }),
    supabase
      .from("goals")
      .select("*")
      .eq("household_id", householdId)
      .order("created_at", { ascending: true })
  ]);

  const error = activitiesRes.error ?? familyMembersRes.error ?? ideasRes.error ?? goalsRes.error;
  if (error) {
    throw new Error(error.message);
  }

  return {
    household,
    activities: (activitiesRes.data ?? []) as ActivityItem[],
    familyMembers: familyMembersRes.data ?? [],
    ideas: (ideasRes.data ?? []) as QuickIdea[],
    goals: goalsRes.data ?? []
  };
}

export async function createActivity(input: {
  householdId: string;
  title: string;
  activityType: string;
  ownerName: string;
  timeLabel: string;
  status: ActivityItem["status"];
}) {
  if (!supabase) {
    return;
  }

  const { error } = await supabase.from("activities").insert({
    household_id: input.householdId,
    title: input.title,
    activity_type: input.activityType,
    owner_name: input.ownerName,
    time_label: input.timeLabel,
    scheduled_date: new Date().toISOString().slice(0, 10),
    status: input.status,
    category: input.activityType,
    color_class: "bg-sky-100 text-sky-700"
  });

  if (error) {
    throw new Error(error.message);
  }
}

export async function createQuickIdea(input: { householdId: string; content: string }) {
  if (!supabase) {
    return;
  }

  const { error } = await supabase.from("quick_ideas").insert({
    household_id: input.householdId,
    content: input.content
  });

  if (error) {
    throw new Error(error.message);
  }
}

export async function updateActivityStatus(input: {
  activityId: string;
  status: ActivityItem["status"];
}) {
  if (!supabase) {
    return;
  }

  const { error } = await supabase
    .from("activities")
    .update({ status: input.status })
    .eq("id", input.activityId);

  if (error) {
    throw new Error(error.message);
  }
}

export async function deleteActivity(activityId: string) {
  if (!supabase) {
    return;
  }

  const { error } = await supabase.from("activities").delete().eq("id", activityId);

  if (error) {
    throw new Error(error.message);
  }
}

export async function convertIdeaToActivity(input: {
  ideaId: string;
  householdId: string;
  content: string;
}) {
  if (!supabase) {
    return;
  }

  const { error: insertError } = await supabase.from("activities").insert({
    household_id: input.householdId,
    title: input.content,
    activity_type: "Idea convertida",
    owner_name: "Compartido",
    time_label: "Por planificar",
    scheduled_date: new Date().toISOString().slice(0, 10),
    status: "Pendiente",
    category: "Ideas",
    color_class: "bg-violet-100 text-violet-700"
  });

  if (insertError) {
    throw new Error(insertError.message);
  }

  const { error: updateError } = await supabase
    .from("quick_ideas")
    .update({ converted: true })
    .eq("id", input.ideaId);

  if (updateError) {
    throw new Error(updateError.message);
  }
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

export async function setupHousehold(input: {
  householdId?: string;
  householdName: string;
  memberName: string;
  memberRole: string;
  color: string;
}) {
  if (!supabase) {
    return demoBundle.household;
  }

  let household;
  let householdError;

  if (input.householdId) {
    const result = await supabase
      .from("households")
      .update({
        name: input.householdName
      })
      .eq("id", input.householdId)
      .select("id, slug, name")
      .single();

    household = result.data;
    householdError = result.error;
  } else {
    const slugBase = slugify(input.householdName) || "mi-hogar";
    const slug = `${slugBase}-${Date.now().toString().slice(-6)}`;
    const result = await supabase
      .from("households")
      .insert({
        slug,
        name: input.householdName
      })
      .select("id, slug, name")
      .single();

    household = result.data;
    householdError = result.error;
  }

  if (householdError || !household) {
    throw new Error("No se pudo crear tu hogar.");
  }

  const { error: memberError } = await supabase.from("family_members").insert({
    household_id: household.id,
    name: input.memberName,
    role: input.memberRole,
    avatar: input.memberName.trim().charAt(0).toUpperCase() || "M",
    color: input.color,
    next_activity: null,
    sort_order: 1
  });

  if (memberError) {
    throw new Error("No se pudo crear tu perfil inicial.");
  }

  return household;
}

export async function createFamilyMember(input: {
  householdId: string;
  name: string;
  role: string;
  color: string;
  sortOrder: number;
}) {
  if (!supabase) {
    return;
  }

  const { error } = await supabase.from("family_members").insert({
    household_id: input.householdId,
    name: input.name,
    role: input.role,
    avatar: input.name.trim().charAt(0).toUpperCase() || "F",
    color: input.color,
    next_activity: null,
    sort_order: input.sortOrder
  });

  if (error) {
    throw new Error(error.message);
  }
}
