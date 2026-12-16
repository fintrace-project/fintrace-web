import {
  Baby,
  Banknote,
  BookOpen,
  Briefcase,
  Bus,
  Car,
  CarTaxiFront,
  CircleArrowDown,
  CircleArrowUp,
  Coffee,
  CreditCard,
  Dumbbell,
  Fuel,
  Gamepad2,
  Gift,
  GraduationCap,
  HandCoins,
  HeartPulse,
  House,
  KeyRound,
  Landmark,
  Laptop,
  Luggage,
  PawPrint,
  Percent,
  PiggyBank,
  Pill,
  Plane,
  Receipt,
  Scissors,
  Shapes,
  Shield,
  Shirt,
  ShoppingBag,
  ShoppingCart,
  Smartphone,
  Sparkles,
  Ticket,
  Utensils,
  Wallet,
  Wifi,
  Zap,
} from 'lucide-react'
import type { ReactElement } from 'react'

// An account's or a category's `icon` is a name from Core's icon set (§4.7, Icons), which says what the icon
// means; the picture is this client's choice. These are the names in use; the rest of the set is a chunk of its
// own (entity-icons-more.tsx, loaded by useEntityIcon), as every picture here adds to each chunk showing an icon,
// and the whole set put two over their bundle limit. Elements rather than components, so rendering one never
// creates a component during render.
export const ENTITY_ICONS: ReadonlyMap<string, ReactElement> = new Map(
  Object.entries({
    'icon.general.income': <CircleArrowDown />,
    'icon.general.expense': <CircleArrowUp />,
    // Not an ellipsis: on a tile that reads as the grids' More button
    'icon.general.others': <Shapes />,
    'icon.general.misc': <Sparkles />,

    'icon.finance.card': <CreditCard />,
    'icon.finance.account': <Landmark />,
    'icon.finance.cash': <Banknote />,
    'icon.finance.wallet': <Wallet />,
    'icon.finance.savings': <PiggyBank />,
    'icon.finance.interest': <Percent />,
    'icon.finance.loan': <HandCoins />,
    'icon.finance.insurance': <Shield />,

    'icon.work.salary': <Briefcase />,
    'icon.work.freelance': <Laptop />,

    'icon.food.groceries': <ShoppingCart />,
    'icon.food.restaurant': <Utensils />,
    'icon.food.cafe': <Coffee />,

    'icon.transport.public-transport': <Bus />,
    'icon.transport.taxi': <CarTaxiFront />,
    'icon.transport.vehicle': <Car />,
    'icon.transport.fuel': <Fuel />,
    'icon.transport.flight': <Plane />,

    'icon.travel.trip': <Luggage />,

    'icon.home.house': <House />,
    'icon.home.rent': <KeyRound />,
    'icon.home.utilities': <Zap />,
    'icon.home.internet': <Wifi />,
    'icon.home.phone': <Smartphone />,
    'icon.home.bills': <Receipt />,

    'icon.health.medical': <HeartPulse />,
    'icon.health.pharmacy': <Pill />,
    'icon.health.fitness': <Dumbbell />,

    'icon.personal.beauty': <Scissors />,

    'icon.shopping.clothes': <Shirt />,
    'icon.shopping.purchases': <ShoppingBag />,
    'icon.shopping.gift': <Gift />,

    'icon.family.kids': <Baby />,
    'icon.family.pets': <PawPrint />,

    'icon.leisure.education': <GraduationCap />,
    'icon.leisure.books': <BookOpen />,

    'icon.entertainment.events': <Ticket />,
    'icon.entertainment.games': <Gamepad2 />,
  }),
)
