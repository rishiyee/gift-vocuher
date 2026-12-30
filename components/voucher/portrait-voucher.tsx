import Image from "next/image";
import type { CSSProperties, ReactNode } from "react";
import { isVoucherCoverImage, type VoucherContent } from "@/lib/voucher";
import styles from "./portrait-voucher.module.css";

const timings = [
  ["Breakfast", "8:30–9:45 AM", "breakfast"],
  ["Lunch", "1:00–3:00 PM", "lunch"],
  ["Snacks", "3:00–6:00 PM", "snacks"],
  ["Dinner", "8:30–10:00 PM", "dinner"],
  ["Pool", "8:00 AM–7:00 PM", "pool"],
  ["Campfire", "7:45–8:30 PM", "campfire"],
];

function Detail({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return <div className={className}><dt className={styles.label}>{label}</dt><dd>{children}</dd></div>;
}

function StayDate({ label, date, time, emphasis = false }: {
  label: string;
  date: string;
  time?: string;
  emphasis?: boolean;
}) {
  const value = date.trim();
  const parts = /^(\d{1,2})\s+([a-z]+)\s+(\d{4})$/i.exec(value);
  const clockTime = time?.trim().replace(/^at\s+/i, "");

  return (
    <div className={styles.dateCard} data-emphasis={emphasis || undefined}>
      <dt className={styles.label}>{label}</dt>
      <dd>
        {parts ? (
          <span className={styles.dateLine}>
            <span className={styles.dateDay}>{parts[1]}</span>{" "}
            <span className={styles.dateMonth}>{parts[2]} <span>{parts[3]}</span></span>
          </span>
        ) : (
          <span className={styles.dateFallback}>{value || "—"}</span>
        )}
        {clockTime && <span className={styles.dateTime}>{clockTime}</span>}
      </dd>
    </div>
  );
}

function CancellationPolicy({ villaType }: { villaType: string }) {
  const suite = /honeymoon|private pool villa/i.test(villaType);
  if (!suite && !/premium|deluxe/i.test(villaType)) return null;

  return (
    <section className={styles.section}>
      <h2>cancellation &amp; date change policy</h2>
      <dl className={styles.policy}>
        {suite ? (
          <Detail label="Honeymoon suite & pool villa">
            <p>Cancellation must be informed at least 07 days prior to stay (excluding check-in date).</p>
            <p>No refund or date change will be provided within 07 days prior to stay.</p>
          </Detail>
        ) : (
          <>
            <Detail label={/premium/i.test(villaType) ? "Premium" : "Deluxe"}>
              <p><strong>08 days prior to stay:</strong> 100% refund.</p>
              <p><strong>07 to 03 days prior:</strong> 50% refund of booking amount (not for the paid amount), or one date change.</p>
              <p><strong>Within 03 days / no-show:</strong> no refund.</p>
            </Detail>
            <Detail label="Date change conditions">
              <p>100% amount to be paid at the time of cancellation or while confirming the new date.</p>
              <p>New date must be within the next 3 months.</p>
              <p>Additional tariff applies on Saturdays and special holidays.</p>
            </Detail>
          </>
        )}
      </dl>
    </section>
  );
}

export function PortraitVoucher({ content }: { content: VoucherContent }) {
  const extras = [
    content.bbqDinner && "BBQ dinner",
    content.candlelightDinner && "Candlelight dinner",
    content.flowerBed && "Flower bed décor",
    content.floatingBreakfast && "Floating breakfast",
  ].filter(Boolean);
  const coverImage = isVoucherCoverImage(content.coverImage ?? "") ? content.coverImage : "";
  const title = content.frontTitle.trim();
  const coverTitle = !title || title.replace(/\s+/g, " ").toUpperCase() === "GIFT VOUCHER"
    ? "Chembarathi\nwelcomes you"
    : title;
  const messageStyle = {
    "--message-scale": content.messageSize / 100,
    fontWeight: content.messageBold ? 700 : 300,
    fontStyle: content.messageItalic ? "italic" : undefined,
    textDecoration: content.messageUnderline ? "underline" : undefined,
  } as CSSProperties;

  return (
    <div className={styles.frame} data-portrait-voucher>
      <article className={styles.voucher} aria-label="Portrait gift voucher">
        <header className={styles.hero}>
          <Image
            src={coverImage || "/voucher-beta/cover.jpg"}
            alt={coverImage ? "Custom voucher cover" : "A pool surrounded by trees at Chembarathi Wayanad"}
            fill
            sizes="(max-width: 540px) 100vw, 1080px"
            unoptimized
            priority
          />
          <div className={styles.lockup}>
            <h1>{coverTitle}</h1>
            <Image src="/voucher-beta/logo.svg" alt="Chembarathi Wayanad" width={156} height={74} loading="eager" unoptimized />
          </div>
        </header>
        <div className={styles.content}>
          <dl className={styles.id}><Detail label="Voucher ID">{content.voucherNumber || "—"}</Detail></dl>
          <section className={styles.intro}>
            <p className={styles.label}>Guest name</p>
            <h2>{content.guestName || "Guest name"}</h2>
            {content.message.trim() && <p className={styles.message} style={messageStyle}>{content.message}</p>}
            {content.sender.trim() && <p className={styles.sender}>{content.sender}</p>}
          </section>
          {(content.guestPhone.trim() || content.guestCount.trim()) && (
            <dl className={styles.details}>
              {content.guestPhone.trim() && <Detail label="Contact number">
                <a href={`tel:${content.guestPhone.replace(/[^+0-9]/g, "")}`}>{content.guestPhone}</a>
              </Detail>}
              {content.guestCount.trim() && <Detail label="Guests">{content.guestCount}</Detail>}
            </dl>
          )}
          <section className={styles.section} aria-label="Stay details">
            <dl className={styles.dateGrid} data-single={content.voucherType !== "dated" && !content.validFrom.trim() || undefined}>
              {content.voucherType === "dated" ? (
                <>
                  <StayDate label="Check-in" date={content.checkInDate} time={content.checkInTime} />
                  <StayDate label="Check-out" date={content.checkOutDate} time={content.checkOutTime} />
                </>
              ) : (
                <>
                  {content.validFrom.trim() && <StayDate label="Valid from" date={content.validFrom} />}
                  <StayDate label="Valid until" date={content.redeemDate} emphasis />
                </>
              )}
            </dl>
            <dl className={styles.details}>
              <Detail label="Cottage">{content.villaType}</Detail>
              {content.mealPlan.trim() && <Detail label="Meal plan">{content.mealPlan}</Detail>}
              {extras.length > 0 && <Detail className={styles.full} label="Extras">{extras.join(" · ")}</Detail>}
            </dl>
          </section>
          <section className={styles.section}>
            <h2>resort timings</h2>
            <dl className={styles.timings}>
              {timings.map(([label, time, icon]) => (
                <div key={label}>
                  <dt><Image src={`/voucher-beta/${icon}.svg`} width={21} height={21} alt="" loading="eager" unoptimized />{label}</dt>
                  <dd>{time}</dd>
                </div>
              ))}
            </dl>
            <p className={styles.note}>Campfire by request, subject to weather on Saturdays and Sundays.</p>
            <h2 className={styles.secondaryHeading}>important information</h2>
            <p>Early check-in and late check-out are subject to availability. Proper pool wear is required for swimming pool entry.</p>
          </section>
          <CancellationPolicy villaType={content.villaType} />
          <footer className={styles.footer}>
            <div><strong>Resort contact</strong>{content.phone && <> · <a href={`tel:${content.phone.replace(/[^+0-9]/g, "")}`}>{content.phone}</a></>}</div>
            <a href="https://chembarathi.com">chembarathi.com</a>
            <a href="https://www.instagram.com/chembarathiwayanad/">@chembarathiwayanad</a>
          </footer>
        </div>
      </article>
    </div>
  );
}
