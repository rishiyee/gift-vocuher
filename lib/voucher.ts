const defaultMessageFormat = {
  messageSize: 100,
  messageBold: false,
  messageItalic: false,
  messageUnderline: false,
};

const templateDefaults = {
  template: "classic" as "classic" | "portrait-beta",
  guestPhone: "",
  guestCount: "",
  validFrom: "",
  mealPlan: "",
  coverImage: "",
};

export type VoucherContent = typeof defaultMessageFormat & typeof templateDefaults & {
  frontTitle: string;
  message: string;
  sender: string;
  backTitle: string;
  voucherNumber: string;
  villaType: string;
  bbqDinner: boolean;
  candlelightDinner: boolean;
  flowerBed: boolean;
  floatingBreakfast: boolean;
  guestName: string;
  voucherType: string;
  checkInDate: string;
  checkInTime: string;
  checkOutDate: string;
  checkOutTime: string;
  redeemDate: string;
  address: string;
  phone: string;
  email: string;
};

export type AiVoucherDraft = {
  message: string;
  sender: string;
  guestName: string;
  voucherNumber: string;
  villaType: string;
  voucherType: "dated" | "open";
  checkInDate: string;
  checkInTime: string;
  checkOutDate: string;
  checkOutTime: string;
  redeemDate: string;
  bbqDinner: boolean;
  candlelightDinner: boolean;
  flowerBed: boolean;
  floatingBreakfast: boolean;
  notes: string[];
};

export const initialVoucherContent: VoucherContent = {
  ...defaultMessageFormat,
  ...templateDefaults,
  frontTitle: "GIFT\nVOUCHER",
  message: "",
  sender: "",
  backTitle: "VOUCHER",
  voucherNumber: "",
  villaType: "PRIVATE POOL VILLA",
  bbqDinner: false,
  candlelightDinner: false,
  flowerBed: false,
  floatingBreakfast: false,
  guestName: "",
  voucherType: "dated",
  checkInDate: "14 September 2026",
  checkInTime: "AT 2:00 PM",
  checkOutDate: "15 September 2026",
  checkOutTime: "AT 11:00 AM",
  redeemDate: "29 November 2026",
  address: "Chembarathi Wayanad Boutique Resort, Close to Sunrise Valley View, Kadassery, Vaduvanchal, Kerala 673581",
  phone: "+91 95267 67340",
  email: "hello@chembarathi.com",
};

export const voucherPageIndices = [0, 1] as const;
export type VoucherPageIndex = (typeof voucherPageIndices)[number];
export type VoucherLayout = "single" | "double" | "canvas";

export function normalizeVoucherLayout(value: unknown): VoucherLayout | null {
  return value === "single" || value === "double" || value === "canvas" ? value : null;
}

export const maxVoucherCoverLength = 750_000;

export const voucherCoverOptions = [
  { value: "", src: "/voucher-beta/cover.jpg", label: "Pool from above" },
  { value: "/voucher-beta/cover-garden.jpg", src: "/voucher-beta/cover-garden.jpg", label: "Garden pavilion" },
  { value: "/voucher-beta/cover-mountain.jpg", src: "/voucher-beta/cover-mountain.jpg", label: "Mountain deck" },
  { value: "/voucher-beta/cover-dining.jpg", src: "/voucher-beta/cover-dining.jpg", label: "Dining pavilion" },
  { value: "/voucher-beta/cover-cottage.jpg", src: "/voucher-beta/cover-cottage.jpg", label: "Forest cottage" },
] as const;

export function isVoucherCustomCoverImage(value: string): boolean {
  return value.length <= maxVoucherCoverLength
    && /^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]*={0,2}$/.test(value);
}

export function isVoucherCoverImage(value: string): boolean {
  return voucherCoverOptions.some((option) => option.value !== "" && option.value === value)
    || isVoucherCustomCoverImage(value);
}

export function getVoucherCoverImage(value: string) {
  return voucherCoverOptions.find((option) => option.value === value)
    ?? (isVoucherCustomCoverImage(value) ? { value, src: value, label: "Custom cover photo" } : voucherCoverOptions[0]);
}

export function normalizeVoucherContent(value: unknown): VoucherContent | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const candidate = value as Record<string, unknown>;
  const normalized: Record<string, string | boolean | number> = {};

  for (const [key, fallback] of Object.entries(initialVoucherContent)) {
    const field = candidate[key] === undefined && (Object.hasOwn(defaultMessageFormat, key) || Object.hasOwn(templateDefaults, key)) ? fallback : candidate[key];
    if (typeof field !== typeof fallback) return null;
    if (key === "template" && field !== "classic" && field !== "portrait-beta") return null;
    if (typeof field === "string") {
      if (key === "coverImage") {
        if (field && !isVoucherCoverImage(field)) return null;
      } else if (field.length > 10_000) return null;
    }
    if (typeof field === "number" && (!Number.isInteger(field) || field < 75 || field > 150)) return null;
    normalized[key] = field as string | boolean | number;
  }

  return normalized as VoucherContent;
}

export function normalizeVoucherPageIndices(value: unknown): VoucherPageIndex[] | null {
  if (!Array.isArray(value) || value.length === 0 || value.length > 2) return null;
  const indices = [...new Set(value)];
  if (indices.some((index) => index !== 0 && index !== 1)) return null;
  return indices as VoucherPageIndex[];
}

const allowedVillaTypes = new Set([
  "DELUXE COTTAGE WITH FOREST VIEW",
  "DELUXE COTTAGE WITH LAWN VIEW",
  "HONEYMOON SUITE",
  "PREMIUM COTTAGE WITH MOUNTAIN VIEW",
  "PREMIUM COTTAGE WITH POOL VIEW AND MOUNTAIN VIEW",
  "PRIVATE POOL VILLA",
]);

export function normalizeAiVoucherDraft(value: unknown): AiVoucherDraft | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const candidate = value as Record<string, unknown>;
  const stringFields = [
    "message", "sender", "guestName", "voucherNumber", "villaType", "voucherType", "checkInDate",
    "checkInTime", "checkOutDate", "checkOutTime", "redeemDate",
  ] as const;
  const booleanFields = ["bbqDinner", "candlelightDinner", "flowerBed", "floatingBreakfast"] as const;

  if (stringFields.some((key) => typeof candidate[key] !== "string" || (candidate[key] as string).length > 1_000)) return null;
  if (booleanFields.some((key) => typeof candidate[key] !== "boolean")) return null;
  if (candidate.voucherType !== "dated" && candidate.voucherType !== "open") return null;
  if (!allowedVillaTypes.has(candidate.villaType as string)) return null;
  if (!Array.isArray(candidate.notes) || candidate.notes.length > 8 || candidate.notes.some((note) => typeof note !== "string" || note.length > 300)) return null;

  return candidate as AiVoucherDraft;
}
