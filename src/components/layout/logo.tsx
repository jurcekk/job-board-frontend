import Link from "next/link";

/** A card pinned to a green notice board. */
export function Logo() {
  return (
    <Link href="/" className="flex min-h-11 items-center gap-2.5 font-heading text-xl font-bold tracking-tight whitespace-nowrap">
      <svg viewBox="0 0 36 36" className="size-9 shrink-0" aria-hidden="true">
        <rect x="1.5" y="1.5" width="33" height="33" rx="9" className="fill-board stroke-frame" strokeWidth="3" />
        <g transform="rotate(-6 18 19)">
          <rect x="10" y="11" width="16" height="16" rx="2.5" fill="#fffdf6" />
          <path d="M13.5 19h9M13.5 22.5h6" stroke="#22604b" strokeWidth="2" strokeLinecap="round" />
        </g>
        <circle cx="18" cy="11.5" r="3" className="fill-marigold" />
      </svg>
      Job Board
    </Link>
  );
}
