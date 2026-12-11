import type { ReactNode } from "react";
import { CardDeal, type DealCard } from "@/components/ui/card-deal";

/**
 * A page section whose cards are dealt in on scroll (CardDeal), with the
 * section heading pinned at the top of the screen above them. Colors come from
 * the site palette: cards fill with the brand green as they fly in, shading in
 * graphite. The panel is transparent, so the page background (and the page-wide
 * mouse light) shows behind the cards in both themes.
 */
export function DealSection({
  id,
  title,
  aside,
  cards,
  columns,
  aspect,
  headroom = 0.26,
}: {
  id: string;
  title: string;
  /** Optional line or link next to the heading. */
  aside?: ReactNode;
  cards: DealCard[];
  columns: number;
  aspect: number;
  headroom?: number;
}) {
  return (
    <div id={id}>
      <CardDeal
        cards={cards}
        columns={columns}
        aspect={aspect}
        // The deal plays on its own once the section is in view (not tied to how far you scroll),
        // so the section is one screen tall: about 1.7 s for 3 cards, 2 s for 5.
        trigger="view"
        duration={1200 + cards.length * 160}
        length={1}
        radius={32}
        tint="#047857" // --color-brand
        tintInk="#ffffff"
        shade="#151a18" // --color-night
        headroom={headroom}
        footroom={0.08}
      >
        {/* Heading, below the sticky site header. On phones it fades out as the card stack scrolls up under it. */}
        <div
          className="absolute inset-x-0 top-24 z-20 mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-4 px-4 sm:px-6"
          style={{ opacity: "clamp(0, 1 - var(--pan) / 120, 1)" }}
        >
          <h2 className="text-5xl sm:text-6xl">{title}</h2>
          {aside}
        </div>
      </CardDeal>
    </div>
  );
}
