"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type RefObject } from "react";
import { Field, FieldDescription, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Switch } from "@/components/ui/switch";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { addDays, format, isValid, parse } from "date-fns";
import { ArrowLeft, Calendar as CalendarIcon, Check, ChevronDown, CircleHelp, ClipboardPaste, Download, Eye, LibraryBig, LoaderCircle, LockKeyhole, Moon, PencilLine, Search, Share2, Sparkles, Sun, Trash2, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { VoucherCoverField } from "@/components/voucher/voucher-cover-field";
import { VoucherPages } from "@/components/voucher/voucher-pages";
import { InstallApp } from "@/components/pwa/install-app";
import { initialVoucherContent as initialContent, type AiVoucherDraft, type VoucherContent, type VoucherLayout, type VoucherPageIndex } from "@/lib/voucher";

const PIN_LENGTH = 4;
type SavedVoucher = { id: string; voucherNumber: string; guestName: string; content: VoucherContent; updatedAt: string };
const VOUCHER_STORAGE_KEY = "gift-voucher-content-v2";
const DEFAULT_MESSAGE = "Wishing you both a lifetime of love, laughter, and beautiful moments together. May this little getaway be the beginning of countless wonderful journeys and cherished memories.";

function toTitleCase(value: string) {
  return value.toLowerCase().replace(/\b\p{L}/gu, (letter) => letter.toUpperCase());
}

function readSavedContent(): VoucherContent {
  if (typeof window === "undefined") return initialContent;
  try {
    const storedValue = window.localStorage.getItem(VOUCHER_STORAGE_KEY);
    if (!storedValue) return initialContent;
    const parsed: unknown = JSON.parse(storedValue);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return initialContent;
    const saved = parsed as Record<string, unknown>;
    const content = Object.fromEntries(
      Object.entries(initialContent).map(([key, fallback]) => [key, typeof saved[key] === typeof fallback ? saved[key] : fallback]),
    ) as VoucherContent;
    // Migrate drafts carrying the old resort booking-line default, not custom numbers.
    if (["918891888818", "8891888818"].includes(content.phone.replace(/\D/g, ""))) {
      content.phone = initialContent.phone;
    }
    return content;
  } catch {
    window.localStorage.removeItem(VOUCHER_STORAGE_KEY);
    return initialContent;
  }
}

function EditorField({ id, label, value, placeholder, multiline = false, disabled = false, onChange }: { id: string; label: string; value: string; placeholder?: string; multiline?: boolean; disabled?: boolean; onChange: (value: string) => void }) {
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      {multiline ? (
        <StudioTextarea id={id} label={label.toLowerCase()} value={value} placeholder={placeholder ?? ""} disabled={disabled} rows={2} onChange={onChange} />
      ) : (
        <StudioInput id={id} label={label} value={value} placeholder={placeholder} disabled={disabled} phone={id === "guest-contact"} onChange={onChange} />
      )}
    </Field>
  );
}

function StudioInput({ id, label, value, placeholder, disabled, search = false, phone = false, onChange }: {
  id: string;
  label: string;
  value: string;
  placeholder?: string;
  disabled?: boolean;
  search?: boolean;
  phone?: boolean;
  onChange: (value: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <div className={`studio-writing-field studio-input-field ${search ? "studio-search-field" : ""}`}>
      {search && <Search className="studio-input-leading" aria-hidden="true" size={18} />}
      <Input
        ref={inputRef}
        id={id}
        className="studio-text-input"
        type={search ? "search" : phone ? "tel" : "text"}
        enterKeyHint={search ? "search" : undefined}
        aria-label={label}
        value={value}
        placeholder={placeholder}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
      />
      {value && !disabled && (
        <button
          className="studio-clear-text"
          type="button"
          aria-label={`Clear ${label.toLowerCase()}`}
          onClick={() => { onChange(""); inputRef.current?.focus(); }}
        >
          <X size={14} strokeWidth={2.5} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

function StudioTextarea({ id, label, value, placeholder, disabled = false, rows = 3, onChange }: {
  id: string;
  label: string;
  value: string;
  placeholder: string;
  disabled?: boolean;
  rows?: number;
  onChange: (value: string) => void;
}) {
  const inputRef = useRef<HTMLTextAreaElement>(null);

  return (
    <div className="studio-writing-field">
      <Textarea
        ref={inputRef}
        id={id}
        className="studio-textarea"
        value={value}
        rows={rows}
        placeholder={placeholder}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
      />
      {value && !disabled && (
        <button
          className="studio-clear-text"
          type="button"
          aria-label={`Clear ${label}`}
          onClick={() => { onChange(""); inputRef.current?.focus(); }}
        >
          <X size={14} strokeWidth={2.5} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

function DateEditorField({ id, label, value, onChange }: { id: string; label: string; value: string; onChange: (value: string) => void }) {
  const parsedDate = parse(value, "d MMMM yyyy", new Date());
  const date = isValid(parsedDate) ? parsedDate : undefined;
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Popover>
        <PopoverTrigger
          id={id}
          render={
            <Button
              variant="outline"
              data-empty={!date}
              className="justify-start text-left font-normal data-[empty=true]:text-muted-foreground"
            />
          }
        >
          <CalendarIcon />
          {date ? format(date, "PPP") : <span>Pick a date</span>}
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0">
          <Calendar mode="single" selected={date} onSelect={(selectedDate) => selectedDate && onChange(format(selectedDate, "d MMMM yyyy"))} />
        </PopoverContent>
      </Popover>
    </Field>
  );
}

export default function Home() {
  const screenRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);

  return (
    <div className="studio-device-stage">
      <div ref={frameRef} className="studio-device-frame">
        <div ref={screenRef} className="studio-device-screen">
          <VoucherStudio screenRef={screenRef} frameRef={frameRef} />
        </div>
      </div>
    </div>
  );
}

function VoucherStudio({ screenRef, frameRef }: {
  screenRef: RefObject<HTMLDivElement | null>;
  frameRef: RefObject<HTMLDivElement | null>;
}) {
  function scrollToTop() {
    const options: ScrollToOptions = { top: 0, behavior: "smooth" };
    const screen = screenRef.current;
    if (screen && getComputedStyle(screen).overflowY === "auto") {
      screen.scrollTo(options);
    } else {
      window.scrollTo(options);
    }
  }

  const [isUnlocked, setIsUnlocked] = useState(false);
  const [showUnlockSuccess, setShowUnlockSuccess] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const [pin, setPin] = useState("");
  const [pinError, setPinError] = useState("");
  const [isUnlocking, setIsUnlocking] = useState(false);
  const pinRef = useRef("");
  const pinInputRef = useRef<HTMLInputElement>(null);
  const [content, setContent] = useState<VoucherContent>(initialContent);
  const [isDark, setIsDark] = useState(false);
  const [hasHydrated, setHasHydrated] = useState(false);
  const [voucherLayout, setVoucherLayout] = useState<VoucherLayout>("single");
  const [exporting, setExporting] = useState<number | "all" | null>(null);
  const [pasteStatus, setPasteStatus] = useState("");
  const [inclusionsVerified, setInclusionsVerified] = useState(false);
  const [exportError, setExportError] = useState("");
  const [downloadNotice, setDownloadNotice] = useState("");
  const [preparedDesktopPdf, setPreparedDesktopPdf] = useState<{ file: File; contentKey: string } | null>(null);
  const [mobileStep, setMobileStep] = useState(0);
  const [hasStartedEditing, setHasStartedEditing] = useState(false);
  const [draftPaused, setDraftPaused] = useState(false);
  const [mobileShareFile, setMobileShareFile] = useState<File | null>(null);
  const [preparationProgress, setPreparationProgress] = useState(0);
  const [preparationRequested, setPreparationRequested] = useState(false);
  const [voucherSource, setVoucherSource] = useState("");
  const [isDrafting, setIsDrafting] = useState(false);
  const [draftNotice, setDraftNotice] = useState("");
  const [draftNotes, setDraftNotes] = useState<string[]>([]);
  const [savedVouchers, setSavedVouchers] = useState<SavedVoucher[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [editingVoucherId, setEditingVoucherId] = useState<string | null>(null);
  const [isLibraryOpen, setIsLibraryOpen] = useState(false);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [librarySearch, setLibrarySearch] = useState("");
  const [libraryError, setLibraryError] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingVoucherId, setDeletingVoucherId] = useState<string | null>(null);
  const [sharingVoucherId, setSharingVoucherId] = useState<string | null>(null);
  const [preparedShare, setPreparedShare] = useState<{ id: string; file: File; content: VoucherContent } | null>(null);
  const update = <Key extends keyof typeof initialContent>(key: Key) => (value: (typeof initialContent)[Key]) => setContent((current) => ({ ...current, [key]: value }));
  const selectedInclusions = [
    content.bbqDinner && "BBQ Dinner",
    content.candlelightDinner && "Candlelight dinner",
    content.flowerBed && "Flower bed decoration",
    content.floatingBreakfast && "Floating breakfast",
  ].filter((inclusion): inclusion is string => Boolean(inclusion));
  const messageState = !content.message.trim() ? "Empty" : content.message === DEFAULT_MESSAGE ? "Autofilled" : "Custom";
  const mobileSteps = ["Design", "Cottage", "Guest", "Review"];
  const stepHeadings = ["What would you like to say?", "Which cottage is booked?", "Who’s staying?", "Ready to send?"];
  const stepDescriptions = [
    "Write a short welcome message for your guests.",
    "Confirm the cottage, voucher number, and extras.",
    "Add the guest and stay dates before reviewing.",
  ];
  const filteredSavedVouchers = savedVouchers.filter((voucher) =>
    `${voucher.voucherNumber} ${voucher.guestName}`.toLocaleLowerCase().includes(librarySearch.trim().toLocaleLowerCase()),
  );

  function changeVoucherLayout(layout: VoucherLayout) {
    if (layout === voucherLayout) return;
    setVoucherLayout(layout);
    if (mobileStep === 3) {
      setMobileShareFile(null);
      setPreparationProgress(0);
      setPreparationRequested(true);
    }
  }

  function changeMobileStep(nextStep: number) {
    if (nextStep > mobileStep) {
      if (mobileStep === 0 && !content.message.trim()) {
        setExportError("Add or autofill the gift message to continue.");
        return;
      }
      if (mobileStep === 1 && (!content.voucherNumber.trim() || !content.villaType.trim() || !inclusionsVerified)) {
        setExportError("Add the voucher number, choose the cottage, and verify the inclusions to continue.");
        return;
      }
      if (mobileStep === 2) {
        const scheduleComplete = content.voucherType === "dated"
          ? Boolean(content.checkInDate.trim() && content.checkInTime.trim() && content.checkOutDate.trim() && content.checkOutTime.trim())
          : Boolean(content.redeemDate.trim());
        if (!content.guestName.trim() || !scheduleComplete) {
          setExportError("Enter the guest name and complete the voucher schedule to continue.");
          return;
        }
      }
    }
    const boundedStep = Math.max(0, Math.min(mobileSteps.length - 1, nextStep));
    setMobileShareFile(null);
    setPreparationProgress(0);
    setPreparationRequested(boundedStep === mobileSteps.length - 1);
    setMobileStep(boundedStep);
    setExportError("");
    scrollToTop();
  }

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      setContent(readSavedContent());
      setIsDark(window.localStorage.getItem("voucher-studio-color-mode") === "dark");
      const savedLayout = window.localStorage.getItem("gift-voucher-layout");
      if (savedLayout === "single" || savedLayout === "double" || savedLayout === "canvas") setVoucherLayout(savedLayout);
      setHasHydrated(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!hasHydrated) return;
    window.localStorage.setItem(VOUCHER_STORAGE_KEY, JSON.stringify(content));
  }, [content, hasHydrated]);

  useEffect(() => {
    if (!hasHydrated) return;
    window.localStorage.setItem("gift-voucher-layout", voucherLayout);
  }, [hasHydrated, voucherLayout]);

  useEffect(() => {
    if (!hasHydrated) return;
    document.documentElement.classList.toggle("dark", isDark);
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", isDark ? "#09090b" : "#ffffff");
    window.localStorage.setItem("voucher-studio-color-mode", isDark ? "dark" : "light");
  }, [hasHydrated, isDark]);

  useEffect(() => {
    const timer = window.setTimeout(() => setShowSplash(false), 420);
    return () => window.clearTimeout(timer);
  }, []);

  function finishUnlock() {
    setShowUnlockSuccess(false);
    setIsUnlocked(true);
    scrollToTop();
  }

  async function unlockApp(candidate: string) {
    setIsUnlocking(true);
    try {
      const response = await fetch("/api/voucher/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: candidate }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "The editor could not be unlocked.");
      setShowUnlockSuccess(true);
      setPinError("");
      void loadSavedVouchers();
      return;
    } catch (error) {
      setPinError(error instanceof Error ? error.message : "The editor could not be unlocked.");
      pinRef.current = "";
      setPin("");
      window.requestAnimationFrame(() => pinInputRef.current?.focus({ preventScroll: true }));
      if ("vibrate" in navigator) navigator.vibrate([80, 50, 80]);
    } finally {
      setIsUnlocking(false);
    }
  }

  function updatePin(value: string) {
    if (pinRef.current.length === PIN_LENGTH) return;
    const nextPin = value.replace(/\D/g, "").slice(0, PIN_LENGTH);
    pinRef.current = nextPin;
    setPin(nextPin);
    setPinError("");
    if (nextPin.length === PIN_LENGTH) void unlockApp(nextPin);
  }

  function openLibrary() {
    setPreviewId(null);
    setIsLibraryOpen(true);
    void loadSavedVouchers();
  }

  async function loadSavedVouchers() {
    setLibraryError("");
    try {
      const response = await fetch("/api/vouchers", { cache: "no-store" });
      if (!response.ok) {
        const result = await response.json().catch(() => null) as { error?: string } | null;
        throw new Error(result?.error || "Saved vouchers could not be loaded.");
      }
      const result = await response.json() as { vouchers?: SavedVoucher[] };
      setSavedVouchers(result.vouchers ?? []);
    } catch (error) {
      console.error("Loading saved vouchers failed.", error);
      setLibraryError(error instanceof Error ? error.message : "Saved vouchers could not be loaded.");
    }
  }

  async function saveVoucher() {
    if (!validateVoucher()) return;
    setIsSaving(true);
    try {
      const response = await fetch("/api/vouchers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: editingVoucherId, content }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "The voucher could not be saved.");
      setDownloadNotice("Voucher details saved to the database.");
      setExportError("");
      await loadSavedVouchers();
    } catch (error) {
      setExportError(error instanceof Error ? error.message : "The voucher could not be saved.");
    } finally {
      setIsSaving(false);
    }
  }

  function openSavedVoucher(id: string) {
    const saved = savedVouchers.find((voucher) => voucher.id === id);
    if (!saved) return;
    setContent({ ...initialContent, ...saved.content });
    setHasStartedEditing(true);
    setEditingVoucherId(saved.id);
    setInclusionsVerified(true);
    setMobileStep(0);
    setMobileShareFile(null);
    setPreparationRequested(false);
    setExportError("");
    setDownloadNotice(`Loaded voucher ${saved.voucherNumber}.`);
    setPreparedShare(null);
    setIsLibraryOpen(false);
  }

  async function deleteSavedVoucher(voucher: SavedVoucher) {
    setDeletingVoucherId(voucher.id);
    setLibraryError("");
    try {
      const response = await fetch("/api/vouchers", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: voucher.id }),
      });
      const result = await response.json().catch(() => null) as { error?: string } | null;
      if (!response.ok) throw new Error(result?.error || "The voucher could not be deleted.");
      setSavedVouchers((current) => current.filter((saved) => saved.id !== voucher.id));
      setConfirmDeleteId(null);
      setPreparedShare((current) => current?.id === voucher.id ? null : current);
      setDownloadNotice(`Voucher ${voucher.voucherNumber} deleted.`);
    } catch (error) {
      setLibraryError(error instanceof Error ? error.message : "The voucher could not be deleted.");
    } finally {
      setDeletingVoucherId(null);
    }
  }

  async function prepareSavedVoucherShare(voucher: SavedVoucher) {
    setSharingVoucherId(voucher.id);
    setLibraryError("");
    try {
      const { blob, fileName } = await requestVoucherPdf([0, 1], voucher.content);
      setPreparedShare({ id: voucher.id, file: new File([blob], fileName, { type: "application/pdf" }), content: voucher.content });
    } catch (error) {
      setLibraryError(error instanceof Error ? error.message : "The voucher PDF could not be prepared.");
    } finally {
      setSharingVoucherId(null);
    }
  }

  async function sharePreparedVoucher(voucher: SavedVoucher) {
    const ready = preparedShare?.id === voucher.id ? preparedShare : null;
    if (!ready) return;
    try {
      const canShareFile = typeof navigator.share === "function"
        && typeof navigator.canShare === "function"
        && navigator.canShare({ files: [ready.file] });
      if (canShareFile) {
        await navigator.share({
          files: [ready.file],
          title: `Gift voucher for ${ready.content.guestName} · ${ready.content.voucherNumber}`,
          text: createShareText(ready.content),
        });
        setDownloadNotice(`Voucher ${voucher.voucherNumber} shared.`);
      } else {
        downloadPdfBlob(ready.file, ready.file.name);
        setDownloadNotice("Sharing is unavailable in this browser, so the voucher PDF was downloaded.");
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setLibraryError(error instanceof Error ? error.message : "The voucher could not be shared.");
    }
  }

  async function pasteInto(field: "message" | "guestName") {
    try {
      const clipboardText = await navigator.clipboard.readText();
      update(field)(field === "guestName" ? toTitleCase(clipboardText.trim()) : clipboardText);
      setPasteStatus(`${field === "guestName" ? "Guest name" : "Message"} pasted.`);
    } catch {
      setPasteStatus("Clipboard access was not available. Use your browser's paste command instead.");
    }
  }

  function validateVoucher() {
    const requiredFields: Array<[string, string]> = [
      [content.frontTitle, "front title"], [content.message, "message"],
      [content.backTitle, "voucher title"], [content.voucherNumber, "voucher number"], [content.villaType, "cottage"], [content.guestName, "guest name"],
      [content.address, "address"], [content.phone, "phone"], [content.email, "email"],
      ...(content.voucherType === "dated"
        ? [[content.checkInDate, "check-in date"], [content.checkInTime, "check-in time"], [content.checkOutDate, "check-out date"], [content.checkOutTime, "check-out time"]] as Array<[string, string]>
        : [[content.redeemDate, "redemption date"]] as Array<[string, string]>),
    ];
    const missingFields = requiredFields.filter(([value]) => !value.trim()).map(([, label]) => label);
    if (missingFields.length || !inclusionsVerified) {
      const fieldMessage = missingFields.length ? `Complete: ${missingFields.join(", ")}.` : "";
      const inclusionMessage = !inclusionsVerified ? " Verify the inclusion selection." : "";
      setExportError(`${fieldMessage}${inclusionMessage}`.trim());
      if ("vibrate" in navigator) navigator.vibrate(80);
      return false;
    }
    setExportError("");
    return true;
  }

  async function pasteVoucherDetails() {
    try {
      const clipboardText = await navigator.clipboard.readText();
      setVoucherSource(clipboardText.trim());
      setDraftNotice("Booking details pasted. Review them, then create the draft.");
    } catch {
      setDraftNotice("Clipboard access was not available. Paste into the box with your browser's paste command.");
    }
  }

  async function draftVoucherWithAi() {
    if (voucherSource.trim().length < 10) {
      setExportError("Paste the booking or voucher details first.");
      return;
    }

    setIsDrafting(true);
    setExportError("");
    setDraftNotice("");
    setDraftNotes([]);
    try {
      const response = await fetch("/api/voucher/draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ source: voucherSource }),
      });
      const result = await response.json().catch(() => null) as { draft?: AiVoucherDraft; error?: string; requestId?: string } | null;
      if (!response.ok || !result?.draft) {
        const reference = result?.requestId ? ` Reference: ${result.requestId}.` : "";
        throw new Error(`${result?.error || "The voucher could not be drafted."}${reference}`);
      }

      const draft = result.draft;
      const draftedContent: VoucherContent = {
        ...content,
        message: draft.message,
        sender: draft.sender.toUpperCase(),
        guestName: draft.guestName,
        voucherNumber: draft.voucherNumber,
        villaType: draft.villaType,
        voucherType: draft.voucherType,
        checkInDate: draft.checkInDate || content.checkInDate,
        checkInTime: draft.checkInTime || content.checkInTime,
        checkOutDate: draft.checkOutDate || content.checkOutDate,
        checkOutTime: draft.checkOutTime || content.checkOutTime,
        redeemDate: draft.redeemDate || content.redeemDate,
        bbqDinner: draft.bbqDinner,
        candlelightDinner: draft.candlelightDinner,
        flowerBed: draft.flowerBed,
        floatingBreakfast: draft.floatingBreakfast,
      };
      setContent(draftedContent);
      setInclusionsVerified(false);
      setDraftNotes(draft.notes);
      let savedNotice = "";
      try {
        const saveResponse = await fetch("/api/vouchers", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content: draftedContent }),
        });
        const saveResult = await saveResponse.json().catch(() => null) as { saved?: { id?: string }; error?: string } | null;
        if (!saveResponse.ok || !saveResult?.saved?.id) throw new Error(saveResult?.error || "The database did not confirm the save.");
        setEditingVoucherId(saveResult.saved.id);
        savedNotice = " Saved to your voucher library.";
        void loadSavedVouchers();
      } catch (saveError) {
        console.error("Saving generated voucher draft failed.", saveError);
        setExportError(`Draft generated but could not be saved: ${saveError instanceof Error ? saveError.message : "check the database connection"}`);
      }
      setDraftNotice(`Draft ready for ${draft.guestName || "your guest"}.${savedNotice} Fine-tune anything below, then review the voucher.`);
      setHasStartedEditing(true);
      setMobileStep(0);
      scrollToTop();
    } catch (error) {
      setExportError(error instanceof Error ? error.message : "The voucher could not be drafted. Please try again.");
    } finally {
      setIsDrafting(false);
    }
  }

  async function requestVoucherPdf(indices: VoucherPageIndex[], voucherContent: VoucherContent = content, layout: VoucherLayout = voucherLayout) {
    const response = await fetch("/api/voucher/pdf", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: voucherContent, indices, layout }),
    });
    if (!response.ok) {
      const result = await response.json().catch(() => null) as { error?: string; code?: string; requestId?: string } | null;
      const reference = result?.requestId ? ` Reference: ${result.requestId}.` : "";
      const code = result?.code ? ` (${result.code})` : "";
      throw new Error(`${result?.error || "The PDF could not be generated."}${code}${reference}`);
    }
    return { blob: await response.blob(), fileName: createPdfFileName(indices, voucherContent, layout) };
  }

  async function downloadVoucherPdf() {
    setDownloadNotice("");
    setExportError("");
    if (!validateVoucher()) return;
    setExporting("all");
    try {
      const { blob, fileName } = await requestVoucherPdf([0, 1]);
      setPreparedDesktopPdf({ file: new File([blob], fileName, { type: "application/pdf" }), contentKey: JSON.stringify({ content, layout: voucherLayout }) });
      downloadPdfBlob(blob, fileName);
      setDownloadNotice("Your voucher PDF is ready. If the download did not start, use the button below.");
    } catch (error) {
      console.error("Voucher PDF generation failed.", error);
      setExportError(error instanceof Error ? error.message : "The PDF could not be downloaded. Please try again.");
    } finally {
      setExporting(null);
    }
  }

  function createPdfFileName(indices: VoucherPageIndex[], voucherContent: VoucherContent = content, layout: VoucherLayout = voucherLayout) {
    const guestFileName = voucherContent.guestName.trim().replace(/[<>:"/\\|?*\u0000-\u001f]/g, "").replace(/\.+$/, "") || "Guest";
    const voucherFileName = voucherContent.voucherNumber.trim().replace(/[<>:"/\\|?*\u0000-\u001f]/g, "").replace(/\.+$/, "") || "No-number";
    const pageSuffix = voucherContent.template === "portrait-beta" ? " - Portrait Beta" : layout === "single" ? " - Single Page" : layout === "canvas" ? " - 4x3 Canvas" : indices.length === 2 ? " - Front and Back" : indices[0] === 0 ? " - Front" : " - Back";
    return `${guestFileName} - ${voucherFileName}${pageSuffix} - ${format(new Date(), "yyyy-MM-dd_HH-mm-ss")}.pdf`;
  }

  function createShareText(voucherContent: VoucherContent = content) {
    const schedule = voucherContent.voucherType === "dated"
      ? [`🗓️ Check-in: ${voucherContent.checkInDate} ${voucherContent.checkInTime}`, `🗓️ Check-out: ${voucherContent.checkOutDate} ${voucherContent.checkOutTime}`]
      : [`🗓️ Valid until: ${voucherContent.redeemDate}`];
    const inclusions = [
      voucherContent.bbqDinner && "BBQ Dinner",
      voucherContent.candlelightDinner && "Candlelight dinner",
      voucherContent.flowerBed && "Flower bed decoration",
      voucherContent.floatingBreakfast && "Floating breakfast",
    ].filter((inclusion): inclusion is string => Boolean(inclusion));
    const lines = [
      "CHEMBARATHI WAYANAD",
      "🎁 Gift Voucher",
      "",
      `Dear ${voucherContent.guestName},`,
      "",
      "Please find your gift voucher attached. We look forward to welcoming you for a memorable stay.",
      "",
      `Voucher no.: ${voucherContent.voucherNumber}`,
      `🏡 Cottage: ${voucherContent.villaType}`,
      schedule,
      inclusions.length ? `Inclusions: ${inclusions.join(", ")}` : "",
      "",
      voucherContent.message.trim(),
      voucherContent.sender.trim() ? `With warm wishes,\n${voucherContent.sender.trim().toUpperCase()}` : "Warm regards,\nChembarathi Wayanad",
    ];
    return lines.flat().filter((line, index, all) => line || all[index - 1]).join("\n");
  }

  function downloadPdfBlob(blob: Blob, fileName: string) {
    const objectUrl = URL.createObjectURL(blob);
    const downloadLink = document.createElement("a");
    downloadLink.href = objectUrl;
    downloadLink.download = fileName;
    downloadLink.rel = "noopener";
    document.body.appendChild(downloadLink);
    downloadLink.click();
    downloadLink.remove();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
  }

  async function shareMobileVoucher() {
    if (!mobileShareFile) return;
    try {
      const canShareFile = typeof navigator.share === "function"
        && typeof navigator.canShare === "function"
        && navigator.canShare({ files: [mobileShareFile] });
      if (canShareFile) {
        setDownloadNotice("Opening the share sheet…");
        await navigator.share({ files: [mobileShareFile], title: `Gift voucher for ${content.guestName} · ${content.voucherNumber}`, text: createShareText() });
        setDownloadNotice("Voucher shared.");
        return;
      }
      downloadPdfBlob(mobileShareFile, mobileShareFile.name);
      setDownloadNotice("Sharing is unavailable in this browser, so the PDF was downloaded instead.");
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      console.error("Voucher save failed.", error);
      setExportError("The voucher could not be shared. Please try again.");
    }
  }

  useEffect(() => {
    if (mobileStep !== 3 || !preparationRequested) return;
    let cancelled = false;
    void (async () => {
      await new Promise<void>((resolve) => window.requestAnimationFrame(() => window.requestAnimationFrame(() => resolve())));
      if (cancelled) return;
      if (!cancelled) {
        setExporting("all");
        setPreparationProgress(5);
      }
      try {
        if (!cancelled) setPreparationProgress(35);
        const { blob, fileName } = await requestVoucherPdf([0, 1]);
        if (!cancelled) {
          setPreparationProgress(100);
          setMobileShareFile(new File([blob], fileName, { type: "application/pdf" }));
        }
      } catch (error) {
        console.error("Gift voucher preparation failed.", error);
        if (!cancelled) {
          setPreparationProgress(0);
          setPreparationRequested(false);
          const reason = error instanceof Error ? error.message : "The PDF service could not prepare the voucher.";
          setExportError(`${reason} Please try preparing the voucher again.`);
        }
      } finally {
        if (!cancelled) setExporting(null);
      }
    })();
    return () => { cancelled = true; };
    // Prepare a new PDF when review opens or its layout changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mobileStep, preparationRequested, voucherLayout]);

  if (!hasHydrated || showSplash) {
    return (
      <main className="studio-splash" aria-label="Loading Chembarathi Voucher Studio" aria-busy="true">
        <Image src="/voucher-beta/logo.svg" alt="Chembarathi Wayanad" width={144} height={72} unoptimized priority />
      </main>
    );
  }

  if (!isUnlocked) {
    return (
      <main className="studio-lock" aria-labelledby="lock-title">
        <div className="studio-lock-bar">
          <span className="studio-lock-brand">Chembarathi</span>
          <Button variant="ghost" size="icon" onClick={() => setIsDark((current) => !current)} aria-label={isDark ? "Use light mode" : "Use dark mode"}>
            {isDark ? <Sun /> : <Moon />}
          </Button>
        </div>
        <div className="studio-lock-intro">
          <span className="studio-lock-symbol"><LockKeyhole aria-hidden="true" size={57} strokeWidth={1.65} /></span>
          <h1 id="lock-title">Welcome back</h1>
          <p id="pin-help">Enter your 4-digit PIN</p>
          <label className="studio-pin-field">
            <span className="sr-only">Access PIN</span>
            <input
              ref={pinInputRef}
              id="app-password"
              type="password"
              inputMode="none"
              autoComplete="current-password"
              maxLength={PIN_LENGTH}
              value={pin}
              readOnly={isUnlocking}
              aria-describedby={pinError ? "pin-help pin-error" : "pin-help"}
              aria-invalid={Boolean(pinError)}
              autoFocus
              onChange={(event) => updatePin(event.target.value)}
              onPaste={(event) => {
                event.preventDefault();
                updatePin(event.clipboardData.getData("text"));
              }}
            />
            <span className="studio-pin-dots" aria-hidden="true">
              {Array.from({ length: PIN_LENGTH }, (_, index) => (
                <span key={index} data-filled={index < pin.length} />
              ))}
            </span>
          </label>
          <div className="studio-pin-feedback" aria-live="polite">
            {pinError && <p id="pin-error" className="text-destructive">{pinError}</p>}
            {isUnlocking && <p role="status">Verifying PIN…</p>}
          </div>
        </div>
        <div className="studio-pin-pad" role="group" aria-label="PIN keypad" aria-busy={isUnlocking}>
          {"1234567890".split("").map((digit) => (
            <button
              key={digit}
              type="button"
              className="studio-pin-key"
              data-zero={digit === "0" || undefined}
              disabled={isUnlocking}
              onPointerDown={(event) => event.preventDefault()}
              onClick={() => updatePin(pinRef.current + digit)}
            >
              {digit}
            </button>
          ))}
          <button
            type="button"
            className="studio-pin-key"
            aria-label="Delete last PIN digit"
            disabled={isUnlocking || !pin}
            onPointerDown={(event) => event.preventDefault()}
            onClick={() => updatePin(pinRef.current.slice(0, -1))}
          >
            <ArrowLeft aria-hidden="true" size={26} strokeWidth={1.7} />
          </button>
        </div>
        <div className="studio-lock-install"><InstallApp /></div>
        <Dialog open={showUnlockSuccess} onOpenChange={(open) => { if (!open && showUnlockSuccess) finishUnlock(); }}>
          <DialogContent portalContainer={frameRef} mobileSheet className="studio-library studio-unlock-sheet">
            <DialogHeader className="studio-unlock-heading"><DialogTitle>Access confirmed</DialogTitle></DialogHeader>
            <div className="studio-unlock-body">
              <span aria-hidden="true" className="studio-unlock-check"><Check size={34} strokeWidth={2.5} /></span>
              <DialogDescription>You’re all set.</DialogDescription>
            </div>
            <div className="studio-unlock-actions"><Button onClick={finishUnlock}>Continue</Button></div>
          </DialogContent>
        </Dialog>
      </main>
    );
  }

  const libraryDialog = (
      <Dialog open={isLibraryOpen} onOpenChange={(open) => {
        setIsLibraryOpen(open);
        if (!open) setPreviewId(null);
      }}>
        <DialogContent portalContainer={frameRef} mobileSheet className="studio-library flex h-[90dvh] max-h-[90dvh] max-w-3xl flex-col gap-4 overflow-hidden p-5 @min-[640px]/studio:max-w-3xl @min-[640px]/studio:h-auto @min-[640px]/studio:max-h-[88dvh] @min-[640px]/studio:p-6">
          <DialogHeader className="shrink-0">
            <DialogTitle className="text-xl">Voucher library</DialogTitle>
            <DialogDescription>Find a saved voucher to edit, share, or delete.</DialogDescription>
          </DialogHeader>
          <StudioInput id="voucher-search" label="Search vouchers" search placeholder="Search by guest or voucher number" value={librarySearch} onChange={setLibrarySearch} />
          {libraryError && <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{libraryError}</p>}
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain pb-2 pr-1 [scrollbar-gutter:stable] [-webkit-overflow-scrolling:touch]">
            {filteredSavedVouchers.length === 0 ? (
              <div className="rounded-xl border border-dashed p-8 text-center">
                <LibraryBig className="mx-auto size-6 text-muted-foreground" />
                <p className="mt-3 text-sm font-medium">{savedVouchers.length ? "No vouchers match that search" : "No saved vouchers yet"}</p>
                <p className="mt-1 text-sm text-muted-foreground">Save a completed voucher to keep it in this library.</p>
              </div>
            ) : filteredSavedVouchers.map((voucher) => {
              const isConfirmingDelete = confirmDeleteId === voucher.id;
              const shareIsReady = preparedShare?.id === voucher.id;
              return (
                <article key={voucher.id} className="studio-voucher-row rounded-2xl border bg-card p-4 @min-[640px]/studio:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate font-semibold">{voucher.guestName}</h3>
                      <p className="mt-0.5 text-sm text-muted-foreground">Voucher {voucher.voucherNumber}</p>
                      <p className="mt-1 break-words text-xs text-muted-foreground">
                        {voucher.content.voucherType === "dated"
                          ? `${voucher.content.checkInDate} · ${voucher.content.checkOutDate}`
                          : `Redeem by ${voucher.content.redeemDate}`}
                        {` · Last edited ${new Date(voucher.updatedAt).toLocaleString()}`}
                      </p>
                    </div>
                    {!isConfirmingDelete ? (
                      <div className="grid w-full grid-cols-2 gap-2 @min-[640px]/studio:flex @min-[640px]/studio:w-auto @min-[640px]/studio:flex-wrap">
                        <Button type="button" size="sm" variant="outline" aria-expanded={previewId === voucher.id} onClick={() => setPreviewId(previewId === voucher.id ? null : voucher.id)}>{previewId === voucher.id ? "Hide preview" : "View voucher"}</Button>
                        <Button className="w-full @min-[640px]/studio:w-auto" type="button" size="sm" variant="outline" onClick={() => openSavedVoucher(voucher.id)}><PencilLine />Edit</Button>
                        <Button className="w-full @min-[640px]/studio:w-auto" type="button" size="sm" variant="outline" onClick={() => shareIsReady ? void sharePreparedVoucher(voucher) : void prepareSavedVoucherShare(voucher)} disabled={sharingVoucherId === voucher.id}>
                          {shareIsReady ? <Share2 /> : <Download />}
                          {sharingVoucherId === voucher.id ? "Preparing…" : shareIsReady ? "Share PDF" : "Prepare share"}
                        </Button>
                        <Button className="w-full @min-[640px]/studio:w-auto" type="button" size="sm" variant="destructive" onClick={() => setConfirmDeleteId(voucher.id)}><Trash2 />Delete</Button>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2 rounded-lg bg-destructive/5 p-2">
                        <span className="px-1 text-xs text-destructive">Delete this voucher permanently?</span>
                        <Button type="button" size="sm" variant="outline" onClick={() => setConfirmDeleteId(null)} disabled={deletingVoucherId === voucher.id}>Keep</Button>
                        <Button type="button" size="sm" variant="destructive" onClick={() => void deleteSavedVoucher(voucher)} disabled={deletingVoucherId === voucher.id}>
                          {deletingVoucherId === voucher.id ? "Deleting…" : "Delete"}
                        </Button>
                      </div>
                    )}
                  </div>
                  {previewId === voucher.id && <div className="mt-3"><VoucherPages content={voucher.content} /></div>}
                </article>
              );
            })}
          </div>
          <p className="text-xs text-muted-foreground">{savedVouchers.length} saved {savedVouchers.length === 1 ? "voucher" : "vouchers"}</p>
        </DialogContent>
      </Dialog>
  );

  const themeButton = (
    <Button variant="ghost" size="icon" onClick={() => setIsDark((current) => !current)} aria-label={isDark ? "Use light mode" : "Use dark mode"}>
      {isDark ? <Sun /> : <Moon />}
    </Button>
  );

  if (!hasStartedEditing) {
    return (
      <main className="studio-start">
        <header className="studio-start-header">
          {themeButton}
          <h1 id="details-title">Create a voucher</h1>
          <Button type="button" variant="ghost" size="icon" aria-label="Saved vouchers" onClick={openLibrary}><LibraryBig /></Button>
        </header>
        <section className="studio-start-main" aria-labelledby="details-title">
          <div className="studio-source-panel">
            <h2 className="studio-question">What are the booking details?</h2>
            <p className="studio-source-intro">Paste the booking confirmation to start an editable draft, or enter the details yourself.</p>
            <Field>
              <div className="studio-source-label">
                <FieldLabel htmlFor="voucher-source">Booking details</FieldLabel>
                <Button type="button" variant="ghost" size="sm" onClick={pasteVoucherDetails} disabled={isDrafting}><ClipboardPaste />Paste</Button>
              </div>
              <StudioTextarea
                id="voucher-source"
                label="booking details"
                rows={4}
                value={voucherSource}
                placeholder="Paste the booking confirmation"
                disabled={isDrafting}
                onChange={setVoucherSource}
              />
              <FieldDescription>Payment and bank details are excluded from the draft.</FieldDescription>
            </Field>
            {draftNotice && <p role="status" className="mt-4 flex items-start gap-2 text-sm"><Check className="mt-0.5 size-4 shrink-0" />{draftNotice}</p>}
            {exportError && <p role="alert" className="mt-4 rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">{exportError}</p>}
          </div>
          <div className="studio-source-actions">
            <Button type="button" onClick={draftVoucherWithAi} disabled={isDrafting || voucherSource.trim().length < 10} aria-busy={isDrafting}>
              {isDrafting ? <LoaderCircle className="motion-safe:animate-spin" /> : <Sparkles />}
              {isDrafting ? "Creating draft…" : "Create editable draft"}
            </Button>
            <Button type="button" variant="outline" disabled={isDrafting} onClick={() => {
              setHasStartedEditing(true);
              if (!draftPaused) setMobileStep(0);
              if (draftPaused && mobileStep === 3 && !mobileShareFile) setPreparationRequested(true);
              setDraftPaused(false);
              setDraftNotice("");
              setExportError("");
              scrollToTop();
            }}><PencilLine />{draftPaused ? "Resume draft" : "Enter manually"}</Button>
            <InstallApp />
          </div>
        </section>
        {libraryDialog}
      </main>
    );
  }

  function saveAndExit() {
    window.localStorage.setItem(VOUCHER_STORAGE_KEY, JSON.stringify(content));
    setDraftPaused(true);
    setHasStartedEditing(false);
    setDraftNotice("Draft saved on this device.");
    setPreparationRequested(false);
    setExporting(null);
    scrollToTop();
  }

  const stepProgress = (
    <div className="studio-progress" role="progressbar" aria-label="Voucher creation progress" aria-valuemin={0} aria-valuemax={mobileSteps.length} aria-valuenow={mobileStep + 1} aria-valuetext={`Step ${mobileStep + 1} of ${mobileSteps.length}: ${mobileSteps[mobileStep]}`}>
      {mobileSteps.map((step, index) => <span key={step} data-reached={index <= mobileStep} />)}
    </div>
  );

  const helpText = [
    "Choose a template and write a welcome message. Use Preview to check how it fits.",
    "Pick the booked cottage and turn on only the extras included in this voucher.",
    "Check the guest name and dates against the booking confirmation.",
    "Review the full voucher. Save it to the library, download it, or share the PDF.",
  ];

  return (
      <main className="studio-workspace min-h-dvh w-full px-0 pb-8 @min-[640px]/studio:px-[clamp(16px,3vw,48px)] @min-[640px]/studio:pb-20">
      <header className="studio-topbar studio-editor-nav no-print">
        <Button type="button" variant="outline" className="studio-header-pill" onClick={saveAndExit}>Save &amp; exit</Button>
        <Dialog>
          <DialogTrigger render={<Button type="button" variant="outline" className="studio-header-pill" />}>
            <CircleHelp />Questions?
          </DialogTrigger>
          <DialogContent portalContainer={frameRef} mobileSheet className="studio-library studio-help-sheet">
            <DialogHeader className="pr-8">
              <DialogTitle>Help with {mobileSteps[mobileStep].toLowerCase()}</DialogTitle>
              <DialogDescription>{helpText[mobileStep]}</DialogDescription>
            </DialogHeader>
          </DialogContent>
        </Dialog>
      </header>
      {libraryDialog}
      {exportError && <div role="alert" className="no-print mx-4 mt-3 rounded-xl bg-destructive/10 px-4 py-3 font-secondary text-sm leading-5 text-destructive @min-[640px]/studio:mx-0 @min-[640px]/studio:mt-4 @min-[640px]/studio:rounded-none">{exportError}</div>}
      {downloadNotice && <div role="status" className="no-print mx-4 mt-3 flex flex-wrap items-center gap-3 rounded-xl bg-zinc-500/10 px-4 py-3 font-secondary text-sm leading-5 text-zinc-700 dark:text-zinc-400 @min-[640px]/studio:mx-0 @min-[640px]/studio:mt-4 @min-[640px]/studio:rounded-none">
        <span>{downloadNotice}</span>
        {preparedDesktopPdf?.contentKey === JSON.stringify({ content, layout: voucherLayout }) && <Button type="button" size="sm" variant="outline" onClick={() => downloadPdfBlob(preparedDesktopPdf.file, preparedDesktopPdf.file.name)}>Download PDF</Button>}
      </div>}

      <div className="voucher-studio-layout studio-flow">
      <section className={`studio-editor-card no-print ${mobileStep === 3 ? "hidden" : "block"}`} aria-labelledby="editor-title">
        <div className="studio-review-tools">
          <Dialog>
            <DialogTrigger render={<Button type="button" variant="ghost" size="sm" />}>
              <Eye />Preview
            </DialogTrigger>
            <DialogContent portalContainer={frameRef} mobileSheet className="studio-library studio-preview-sheet">
              <DialogHeader className="pr-8"><DialogTitle>Voucher preview</DialogTitle><DialogDescription>Preview of the current draft.</DialogDescription></DialogHeader>
              <div className="min-h-0 overflow-y-auto overscroll-contain">
                <VoucherPages content={content} layout={voucherLayout} />
              </div>
            </DialogContent>
          </Dialog>
        </div>
        <div className="studio-step-heading">
          <h1 id="editor-title">{stepHeadings[mobileStep]}</h1>
          <p>{stepDescriptions[mobileStep]}</p>
        </div>
        {draftNotes.length > 0 && (
          <ul className="mt-4 list-disc space-y-1 rounded-xl bg-zinc-50 px-7 py-3 text-xs leading-5 text-zinc-900 dark:bg-zinc-950/40 dark:text-zinc-200">
            {draftNotes.map((note) => <li key={note}>{note}</li>)}
          </ul>
        )}
        <div>
          <div className={`${mobileStep === 0 ? "block" : "hidden"} studio-design-step`}>
              <div>
              <FieldSet>
                <FieldLegend className="sr-only">Voucher copy</FieldLegend>
                <Field>
                  <div className="flex items-center justify-between gap-3">
                    <FieldLabel htmlFor="message">Message</FieldLabel>
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      <Badge variant={messageState === "Autofilled" ? "secondary" : "outline"}>{messageState}</Badge>
                      <Button type="button" variant="outline" size="sm" onClick={() => update("message")(DEFAULT_MESSAGE)}>Autofill</Button>
                      <Button type="button" variant="outline" size="sm" onClick={() => pasteInto("message")}>Paste</Button>
                    </div>
                  </div>
                  <StudioTextarea id="message" label="message" value={content.message} placeholder="Write a personal message" onChange={update("message")} />
                  <details className="studio-formatting">
                    <summary>Format message <ChevronDown aria-hidden="true" size={17} /></summary>
                  <div role="group" aria-label="Message formatting" className="flex flex-wrap items-center gap-2">
                    <label htmlFor="message-size" className="text-sm">Font size</label>
                    <select id="message-size" className="h-8 rounded-md border bg-background px-2 text-sm"
                      value={content.messageSize} onChange={(event) => update("messageSize")(Number(event.target.value))}>
                      {[75, 90, 100, 110, 125, 150].map((size) => <option key={size} value={size}>{size}%</option>)}
                    </select>
                    {([["messageBold", "Bold"], ["messageItalic", "Italic"], ["messageUnderline", "Underline"]] as const).map(([key, label]) => (
                      <Button key={key} type="button" size="sm" variant={content[key] ? "default" : "outline"}
                        aria-pressed={content[key]} onClick={() => update(key)(!content[key])}>{label}</Button>
                    ))}
                  </div>
                  </details>
                </Field>
          <fieldset className="studio-template-picker">
            <legend>Voucher template</legend>
            <div className="studio-choice-group">
              <button className="studio-choice" type="button" aria-pressed={content.template === "classic"} onClick={() => update("template")("classic")}>Classic</button>
              <button className="studio-choice" type="button" aria-pressed={content.template === "portrait-beta"} onClick={() => update("template")("portrait-beta")}>Portrait <span>Beta</span></button>
            </div>
          </fieldset>
                {mobileStep === 0 && content.template === "portrait-beta" && (
                  <VoucherCoverField value={content.coverImage} onChange={update("coverImage")} />
                )}
                <EditorField id="front-title" label="Title" value={content.frontTitle} multiline disabled={content.template !== "portrait-beta"} onChange={update("frontTitle")} />
                <EditorField id="sender" label="Sender" value={content.sender.toUpperCase()} placeholder="Enter sender name" onChange={(value) => update("sender")(value.toUpperCase())} />
              </FieldSet>
              </div>
          </div>

          <div className={`${mobileStep === 1 ? "block" : "hidden"} studio-inclusions-step mt-3 rounded-xl bg-white px-4 py-4 shadow-xs dark:bg-zinc-900 @min-[640px]/studio:mt-4 @min-[640px]/studio:px-4`}>
            <div>
              <FieldSet>
              <FieldLegend className="sr-only">Voucher &amp; inclusions</FieldLegend>
              <EditorField id="back-title" label="Voucher title" value={content.backTitle} disabled onChange={update("backTitle")} />
              <EditorField id="voucher-number" label="Voucher number" value={content.voucherNumber} placeholder="e.g. GV-2026-014" onChange={update("voucherNumber")} />
              <Field>
                <FieldLabel htmlFor="villa-type">Cottage</FieldLabel>
                <Select value={content.villaType} onValueChange={(value) => value && update("villaType")(value)}>
                  <SelectTrigger id="villa-type" className="w-full"><SelectValue placeholder="Select a villa" /></SelectTrigger>
                  <SelectContent className="studio-cottage-options" alignItemWithTrigger={false} align="start">
                    <SelectItem value="DELUXE COTTAGE WITH FOREST VIEW">Deluxe Cottage with Forest View</SelectItem>
                    <SelectItem value="DELUXE COTTAGE WITH LAWN VIEW">Deluxe Cottage with Lawn View</SelectItem>
                    <SelectItem value="HONEYMOON SUITE">Honeymoon Suite</SelectItem>
                    <SelectItem value="PREMIUM COTTAGE WITH MOUNTAIN VIEW">Premium Cottage with Mountain View</SelectItem>
                    <SelectItem value="PREMIUM COTTAGE WITH POOL VIEW AND MOUNTAIN VIEW">Premium Cottage with Pool View and Mountain View</SelectItem>
                    <SelectItem value="PRIVATE POOL VILLA">Private Pool Villa</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              <Field>
                <h2 className="studio-inclusion-heading">Inclusions</h2>
                <div className="studio-inclusion-list">
                  {([
                    ["bbqDinner", "bbq-dinner", "BBQ dinner"],
                    ["candlelightDinner", "candlelight-dinner", "Candlelight dinner"],
                    ["flowerBed", "flower-bed", "Flower bed"],
                    ["floatingBreakfast", "floating-breakfast", "Floating breakfast"],
                  ] as const).map(([key, id, label]) => (
                    <Field key={id} orientation="horizontal" className="studio-inclusion-row">
                      <FieldLabel htmlFor={id} className="cursor-pointer">{label}</FieldLabel>
                      <Switch id={id} checked={content[key]} onCheckedChange={(value) => { update(key)(value); setInclusionsVerified(false); }} />
                    </Field>
                  ))}
                </div>
                {selectedInclusions.length === 0 && <FieldDescription>No inclusions will be shown on the voucher.</FieldDescription>}
                <Field orientation="horizontal" className="mt-2 min-h-12 gap-3 rounded-xl bg-zinc-50 px-3 py-2 dark:bg-zinc-950/30">
                  <Checkbox id="verify-inclusions" checked={inclusionsVerified} onCheckedChange={setInclusionsVerified} />
                  <FieldLabel htmlFor="verify-inclusions" className="min-h-10 flex-1 cursor-pointer leading-5">I verified the inclusion selection</FieldLabel>
                </Field>
              </Field>
              </FieldSet>
            </div>
          </div>

          <div className={`${mobileStep === 2 ? "block" : "hidden"} mt-3 rounded-xl bg-white px-4 py-4 shadow-xs dark:bg-zinc-900 @min-[640px]/studio:mt-4 @min-[640px]/studio:px-4`}>
            <div>
              {content.template === "portrait-beta" && (
                <div className="studio-beta-fields">
                  <EditorField id="guest-contact" label="Guest contact" value={content.guestPhone} onChange={update("guestPhone")} />
                  <EditorField id="guest-count" label="Guests" value={content.guestCount} placeholder="e.g. 2 adults" onChange={update("guestCount")} />
                  <EditorField id="meal-plan" label="Meal plan" value={content.mealPlan} onChange={update("mealPlan")} />
                  {content.voucherType === "open" && <DateEditorField id="valid-from" label="Valid from" value={content.validFrom} onChange={update("validFrom")} />}
                </div>
              )}
              <FieldSet>
              <FieldLegend className="sr-only">Guest &amp; stay</FieldLegend>
              <Field>
                <div className="flex items-center justify-between gap-3">
                  <FieldLabel htmlFor="guest-name">Guest name</FieldLabel>
                  <Button type="button" variant="outline" size="sm" onClick={() => pasteInto("guestName")}>Paste</Button>
                </div>
                <StudioInput id="guest-name" label="Guest name" value={content.guestName} placeholder="Enter guest name" onChange={(name) => update("guestName")(toTitleCase(name))} />
              </Field>
              <Field>
                <FieldLabel>Voucher schedule</FieldLabel>
                <RadioGroup value={content.voucherType} onValueChange={(value) => update("voucherType")(value)}>
                  <Field orientation="horizontal" className="min-h-12 gap-3 rounded-xl border border-zinc-200 px-3 py-2 dark:border-zinc-800">
                    <RadioGroupItem id="dated-voucher" value="dated" />
                    <FieldLabel htmlFor="dated-voucher" className="min-h-10 flex-1 cursor-pointer leading-5">Specific dates</FieldLabel>
                  </Field>
                  <Field orientation="horizontal" className="min-h-12 gap-3 rounded-xl border border-zinc-200 px-3 py-2 dark:border-zinc-800">
                    <RadioGroupItem id="open-voucher" value="open" />
                    <FieldLabel htmlFor="open-voucher" className="min-h-10 flex-1 cursor-pointer leading-5">No specific date</FieldLabel>
                  </Field>
                </RadioGroup>
              </Field>
              {content.voucherType === "dated" ? (
                <>
                  <DateEditorField id="check-in-date" label="Check-in date" value={content.checkInDate} onChange={(checkInDate) => {
                    const parsedCheckIn = parse(checkInDate, "d MMMM yyyy", new Date());
                    setContent((current) => ({
                      ...current,
                      checkInDate,
                      checkOutDate: isValid(parsedCheckIn) ? format(addDays(parsedCheckIn, 1), "d MMMM yyyy") : current.checkOutDate,
                    }));
                  }} />
                  <EditorField id="check-in-time" label="Check-in time" value={content.checkInTime} disabled onChange={update("checkInTime")} />
                  <DateEditorField id="check-out-date" label="Check-out date" value={content.checkOutDate} onChange={update("checkOutDate")} />
                  <EditorField id="check-out-time" label="Check-out time" value={content.checkOutTime} disabled onChange={update("checkOutTime")} />
                </>
              ) : (
                <DateEditorField id="redeem-date" label="Redeem before" value={content.redeemDate} onChange={update("redeemDate")} />
              )}
              </FieldSet>
            </div>
          </div>
        </div>
      </section>
      {mobileStep !== 3 && (
        <div className={`studio-step-actions studio-sticky-actions no-print ${mobileStep === 1 ? "studio-inclusion-actions" : ""}`}>
          {stepProgress}
          <Button className="studio-step-back" variant="ghost" onClick={() => mobileStep > 0 ? changeMobileStep(mobileStep - 1) : saveAndExit()}>Back</Button>
          <Button className="studio-step-next" onClick={() => changeMobileStep(mobileStep + 1)}>{mobileStep === 2 ? "Review voucher" : "Next"}</Button>
        </div>
      )}

      {mobileStep === 3 && (
      <section className="studio-preview-card voucher-print-area studio-review" aria-label="Voucher pages">
        <div className="voucher-print-chrome studio-step-heading">
          <h1>{stepHeadings[3]}</h1>
          <p>{content.guestName} · {content.voucherNumber}</p>
        </div>
        <div className="voucher-print-chrome studio-review-panel">
          {content.template !== "portrait-beta" && (
            <div className="studio-choice-group" role="group" aria-label="Voucher print layout">
              {([["single", "Single page"], ["double", "Double page"], ["canvas", "4:3 canvas"]] as const).map(([layout, label]) => (
                <button className="studio-choice" key={layout} type="button" aria-pressed={voucherLayout === layout} onClick={() => changeVoucherLayout(layout)}>{label}</button>
              ))}
            </div>
          )}
        </div>
        <VoucherPages content={content} interactivePreview layout={voucherLayout} />
        <div className="voucher-print-chrome studio-review-actions studio-sticky-actions">
          {stepProgress}
          <Button variant="ghost" className="studio-step-back" onClick={() => changeMobileStep(2)}>Back</Button>
          <Button variant="outline" onClick={saveVoucher} disabled={isSaving} aria-busy={isSaving}>
            {isSaving && <LoaderCircle className="motion-safe:animate-spin" />}{isSaving ? "Saving…" : "Save voucher"}
          </Button>
          <Button variant="outline" onClick={() => mobileShareFile ? downloadPdfBlob(mobileShareFile, mobileShareFile.name) : void downloadVoucherPdf()} disabled={exporting !== null} aria-busy={exporting !== null && !preparationRequested}>
            {exporting !== null && !preparationRequested ? <LoaderCircle className="motion-safe:animate-spin" /> : <Download />}
            {exporting !== null && !preparationRequested ? "Downloading…" : "Download PDF"}
          </Button>
          <Button onClick={mobileShareFile ? shareMobileVoucher : () => setPreparationRequested(true)} disabled={!mobileShareFile && preparationRequested} aria-busy={!mobileShareFile && preparationRequested}>
            {!mobileShareFile && preparationRequested ? <LoaderCircle className="motion-safe:animate-spin" /> : <Share2 />}
            {mobileShareFile ? "Share PDF" : preparationRequested ? `Preparing ${preparationProgress}%` : "Prepare PDF"}
          </Button>
        </div>
      </section>
      )}
      </div>

      <p className="sr-only" aria-live="polite">{pasteStatus}</p>
    </main>
  );
}
