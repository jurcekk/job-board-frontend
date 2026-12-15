import {
  Briefcase,
  ChartColumn,
  Code,
  Compass,
  GraduationCap,
  Handshake,
  Headset,
  HeartPulse,
  Landmark,
  Megaphone,
  MonitorCog,
  Palette,
  Scale,
  Truck,
  UsersRound,
  UtensilsCrossed,
  Wrench,
  type LucideIcon,
} from "lucide-react";

/** By name, because ids are whatever the database gave them. A category we don't know gets a briefcase. */
const ICONS: Record<string, LucideIcon> = {
  "Software Development": Code,
  "Data & Analytics": ChartColumn,
  "IT Operations & Support": MonitorCog,
  "Design & UX": Palette,
  "Product Management": Compass,
  "Marketing & Communications": Megaphone,
  "Sales & Business Development": Handshake,
  "Customer Service": Headset,
  "Finance & Accounting": Landmark,
  "Human Resources": UsersRound,
  Legal: Scale,
  "Engineering & Manufacturing": Wrench,
  Healthcare: HeartPulse,
  "Education & Training": GraduationCap,
  "Logistics & Supply Chain": Truck,
  "Hospitality & Tourism": UtensilsCrossed,
};

export function categoryIcon(name: string): LucideIcon {
  return ICONS[name] ?? Briefcase;
}
