import {
  Baby,
  BookOpen,
  Briefcase,
  Car,
  Circle,
  CircleDashed,
  Clapperboard,
  Coffee,
  CreditCard,
  Dumbbell,
  Fuel,
  Gamepad2,
  Gift,
  GraduationCap,
  HeartPulse,
  Home,
  Landmark,
  type LucideIcon,
  Music,
  PawPrint,
  Phone,
  PiggyBank,
  Plane,
  Receipt,
  ShoppingBag,
  Tag,
  TrendingUp,
  Utensils,
  Wallet,
  Wifi,
} from "lucide-react";

/**
 * Curated icon set offered in the category picker. Keys are what's stored on
 * `Category.icon`; keep this list append-only so existing categories never
 * end up pointing at a removed icon (the `Tag` fallback below covers that
 * case regardless).
 */
export const CATEGORY_ICONS = {
  utensils: Utensils,
  car: Car,
  "shopping-bag": ShoppingBag,
  clapperboard: Clapperboard,
  receipt: Receipt,
  "heart-pulse": HeartPulse,
  home: Home,
  "circle-dashed": CircleDashed,
  wallet: Wallet,
  briefcase: Briefcase,
  "trending-up": TrendingUp,
  plane: Plane,
  "graduation-cap": GraduationCap,
  gift: Gift,
  dumbbell: Dumbbell,
  coffee: Coffee,
  phone: Phone,
  wifi: Wifi,
  fuel: Fuel,
  "paw-print": PawPrint,
  baby: Baby,
  "book-open": BookOpen,
  music: Music,
  "gamepad-2": Gamepad2,
  "credit-card": CreditCard,
  "piggy-bank": PiggyBank,
  landmark: Landmark,
  circle: Circle,
} satisfies Record<string, LucideIcon>;

export type CategoryIconName = keyof typeof CATEGORY_ICONS;

export function getCategoryIcon(icon: string | null | undefined): LucideIcon {
  if (icon && icon in CATEGORY_ICONS) {
    return CATEGORY_ICONS[icon as CategoryIconName];
  }
  return Tag;
}
