import type { PlannerBundle } from "./types";

export const demoBundle: PlannerBundle = {
  household: {
    id: "demo-household",
    slug: "hogar-demo",
    name: "Familia Flow Demo"
  },
  activities: [
    {
      id: "1",
      household_id: "demo-household",
      title: "Llevar a Emma al dentista",
      description: "Control anual",
      activity_type: "Cita médica",
      category: "Salud",
      scheduled_date: new Date().toISOString().slice(0, 10),
      time_label: "09:30 - 10:15",
      duration_minutes: 45,
      priority: "alta",
      energy_level: "media",
      location: null,
      tags: [],
      owner_name: "Laura",
      repeat_label: null,
      color_class: "bg-rose-100 text-rose-700",
      status: "En curso",
      created_at: new Date().toISOString()
    },
    {
      id: "2",
      household_id: "demo-household",
      title: "Bloque de enfoque: propuesta UX",
      description: "Preparar entregable del sprint",
      activity_type: "Trabajo",
      category: "Trabajo",
      scheduled_date: new Date().toISOString().slice(0, 10),
      time_label: "11:00 - 12:30",
      duration_minutes: 90,
      priority: "alta",
      energy_level: "alta",
      location: null,
      tags: [],
      owner_name: "Diego",
      repeat_label: null,
      color_class: "bg-amber-100 text-amber-700",
      status: "Pendiente",
      created_at: new Date().toISOString()
    }
  ],
  familyMembers: [
    { id: "1", household_id: "demo-household", name: "Laura", role: "Mamá", avatar: "L", color: "bg-rose-400", next_activity: "Dentista 09:30", sort_order: 1 },
    { id: "2", household_id: "demo-household", name: "Diego", role: "Papá", avatar: "D", color: "bg-amber-400", next_activity: "Sprint UX 11:00", sort_order: 2 },
    { id: "3", household_id: "demo-household", name: "Emma", role: "Hija", avatar: "E", color: "bg-sky-400", next_activity: "Piano 16:00", sort_order: 3 },
    { id: "4", household_id: "demo-household", name: "Lucas", role: "Hijo", avatar: "L", color: "bg-emerald-400", next_activity: "Fútbol 18:30", sort_order: 4 }
  ],
  ideas: [
    { id: "1", household_id: "demo-household", content: "Planear picnic del domingo en el parque", converted: false, created_at: new Date().toISOString() },
    { id: "2", household_id: "demo-household", content: "Crear lista de recetas para cenas rápidas", converted: false, created_at: new Date().toISOString() }
  ],
  goals: [
    { id: "1", household_id: "demo-household", title: "Aprender UX Research", progress: 45, detail: "12 de 30 horas", created_at: new Date().toISOString() },
    { id: "2", household_id: "demo-household", title: "Dormir mejor", progress: 70, detail: "5 noches saludables de 7", created_at: new Date().toISOString() },
    { id: "3", household_id: "demo-household", title: "Tiempo de calidad en familia", progress: 62, detail: "8 momentos de 13", created_at: new Date().toISOString() }
  ]
};
