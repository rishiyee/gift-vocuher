"use client";

import { useSyncExternalStore } from "react";
import { VoucherPages } from "@/components/voucher/voucher-pages";
import type { VoucherContent, VoucherLayout, VoucherPageIndex } from "@/lib/voucher";

type VoucherPrintData = {
  content: VoucherContent;
  indices: VoucherPageIndex[];
  layout: VoucherLayout;
};

declare global {
  interface Window {
    __VOUCHER_PRINT_DATA__?: VoucherPrintData;
  }
}

export function VoucherPrintClient() {
  const data = useSyncExternalStore(
    () => () => undefined,
    () => window.__VOUCHER_PRINT_DATA__ ?? null,
    () => null,
  );

  if (!data) return null;

  if (data.content.template === "portrait-beta") {
    return <div data-pdf-ready="true"><VoucherPages content={data.content} /></div>;
  }

  return (
    <main className={`voucher-studio-layout voucher-print-layout-${data.layout}`} data-pdf-ready="true">
      <section className="voucher-print-area" aria-label="Voucher pages">
        <VoucherPages content={data.content} indices={data.indices} layout={data.layout} />
      </section>
    </main>
  );
}
