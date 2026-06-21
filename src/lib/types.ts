export type TabId =
  | "inicio"
  | "actividades"
  | "agenda"
  | "familia"
  | "juegos"
  | "ideas"
  | "objetivos"
  | "estadisticas";

export type Household = {
  id: string;
  slug: string;
  name: string;
};

export type ActivityItem = {
  id: string;
  household_id: string;
  title: string;
  description: string | null;
  activity_type: string;
  category: string | null;
  scheduled_date: string;
  time_label: string;
  duration_minutes: number;
  priority: string;
  energy_level: string;
  location: string | null;
  tags: string[];
  owner_name: string;
  repeat_label: string | null;
  color_class: string;
  status: "En curso" | "Pendiente" | "Listo";
  created_at: string;
};

export type FamilyMember = {
  id: string;
  household_id: string;
  name: string;
  role: string;
  avatar: string;
  color: string;
  next_activity: string | null;
  sort_order: number;
};

export type QuickIdea = {
  id: string;
  household_id: string;
  content: string;
  converted: boolean;
  created_at: string;
};

export type Goal = {
  id: string;
  household_id: string;
  title: string;
  progress: number;
  detail: string;
  created_at: string;
};

export type PlannerBundle = {
  household: Household;
  activities: ActivityItem[];
  familyMembers: FamilyMember[];
  ideas: QuickIdea[];
  goals: Goal[];
};
