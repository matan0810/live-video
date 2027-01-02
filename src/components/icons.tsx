import type { ReactNode } from 'react';

interface IconProps {
  isFilled?: boolean;
  className?: string;
}

function Icon({ children, isFilled = false, className }: IconProps & { children: ReactNode }) {
  return (
    <svg
      className={className}
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill={isFilled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export function StarIcon({ isFilled }: IconProps) {
  return (
    <Icon isFilled={isFilled}>
      <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 2.9 1.1-6.2L3 9.6l6.2-.9z" />
    </Icon>
  );
}

/** Two arrows meeting (fold all) or parting (open all). */
export function FoldAllIcon({ opens }: { opens: boolean }) {
  return (
    <Icon>
      <path d={opens ? 'm7 9 5-5 5 5M7 15l5 5 5-5' : 'm7 4 5 5 5-5M7 20l5-5 5 5'} />
    </Icon>
  );
}

export function CloseIcon() {
  return (
    <Icon>
      <path d="M6 6l12 12M18 6 6 18" />
    </Icon>
  );
}

export function AlertIcon() {
  return (
    <Icon>
      <path d="M12 4 2.8 20h18.4zM12 10v4M12 17v.1" />
    </Icon>
  );
}

export function ListIcon() {
  return (
    <Icon>
      <path d="M4 6h16M4 12h16M4 18h16" />
    </Icon>
  );
}

/** The handle a line is dragged by. */
export function GripIcon() {
  return (
    <Icon>
      <path d="M4 9h16M4 15h16" />
    </Icon>
  );
}

/** Lines, and an arrow up and down beside them: their order is changed. */
export function ReorderIcon() {
  return (
    <Icon>
      <path d="M3 6h8M3 12h8M3 18h8M18 4v16M15 7l3-3 3 3M15 17l3 3 3-3" />
    </Icon>
  );
}

export function PlusIcon() {
  return (
    <Icon>
      <path d="M12 5v14M5 12h14" />
    </Icon>
  );
}

export function ShareIcon() {
  return (
    <Icon>
      <path d="M12 15V3m0 0L8 7m4-4 4 4" />
      <path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
    </Icon>
  );
}

export function CheckIcon() {
  return (
    <Icon>
      <path d="m5 12 5 5 9-10" />
    </Icon>
  );
}

/** The channel guide: logos in a panel beside the picture. */
export function GuideIcon() {
  return (
    <Icon>
      <rect x="2" y="5" width="20" height="14" rx="2" />
      <path d="M15 5v14M18.5 9h.01M18.5 12h.01M18.5 15h.01" />
    </Icon>
  );
}

export function TheaterIcon() {
  return (
    <Icon>
      <rect x="2" y="6" width="20" height="12" rx="2" />
    </Icon>
  );
}

export function FlagIcon() {
  return (
    <Icon>
      <path d="M5 21V4m0 0h11l-2 4 2 4H5" />
    </Icon>
  );
}

export function MoreIcon() {
  return (
    <Icon isFilled>
      <circle cx="12" cy="5" r="1.6" />
      <circle cx="12" cy="12" r="1.6" />
      <circle cx="12" cy="19" r="1.6" />
    </Icon>
  );
}

export function PersonIcon() {
  return (
    <Icon>
      <circle cx="12" cy="8" r="4" />
      <path d="M4.5 20a7.5 7.5 0 0 1 15 0" />
    </Icon>
  );
}

export function GridIcon() {
  return (
    <Icon>
      <rect x="3" y="4" width="8" height="7" rx="1.5" />
      <rect x="13" y="4" width="8" height="7" rx="1.5" />
      <rect x="3" y="13" width="8" height="7" rx="1.5" />
      <rect x="13" y="13" width="8" height="7" rx="1.5" />
    </Icon>
  );
}

export function ExpandIcon() {
  return (
    <Icon>
      <path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7" />
    </Icon>
  );
}

export function SpeakerIcon() {
  return (
    <Icon isFilled>
      <path d="M4 9h4l5-4v14l-5-4H4z" />
    </Icon>
  );
}

export function TvIcon() {
  return (
    <Icon>
      <rect x="3" y="6" width="18" height="12" rx="2" />
      <path d="M8 21h8M9 3l3 3 3-3" />
    </Icon>
  );
}

export function RadioIcon() {
  return (
    <Icon>
      <rect x="3" y="8" width="18" height="12" rx="2" />
      <circle cx="15.5" cy="14" r="2.5" />
      <path d="M7 12h3M7 16h3M5 8l11-5" />
    </Icon>
  );
}

export function MoonIcon() {
  return (
    <Icon>
      <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />
    </Icon>
  );
}

export function GearIcon() {
  return (
    <Icon>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
    </Icon>
  );
}

/** Points down; the caller turns it for an open row. */
export function CaretIcon({ className }: { className?: string }) {
  return (
    <Icon className={className}>
      <path d="m6 9 6 6 6-6" />
    </Icon>
  );
}

/**
 * Skip back or forward by some seconds: a circular arrow with the number inside. Time moves
 * sideways (as the ← → keys do); the channel buttons move up and down (↑ ↓).
 */
export function SeekIcon({
  direction,
  seconds,
}: {
  direction: 'back' | 'forward';
  seconds: number;
}) {
  const isBack = direction === 'back';
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={isBack ? 'M3 12a9 9 0 1 0 3-6.7' : 'M21 12a9 9 0 1 1-3-6.7'} />
      <path d={isBack ? 'M3 4v5h5' : 'M21 4v5h-5'} />
      <text
        x="12"
        y="15.6"
        textAnchor="middle"
        fill="currentColor"
        stroke="none"
        fontSize="8"
        fontWeight="700"
      >
        {seconds}
      </text>
    </svg>
  );
}

export function CopyIcon() {
  return (
    <Icon>
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15V5a1 1 0 0 1 1-1h9" />
    </Icon>
  );
}

export function SignOutIcon() {
  return (
    <Icon>
      <path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M15 8l4 4-4 4M19 12H9" />
    </Icon>
  );
}

export function AdminIcon() {
  return (
    <Icon>
      <path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6zM9 11.5l2 2 4-4" />
    </Icon>
  );
}

/** Points back in a right-to-left page; the caller turns it for the other direction. */
export function BackIcon() {
  return (
    <Icon>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </Icon>
  );
}

export function SignInIcon() {
  return (
    <Icon>
      <path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M9 8l4 4-4 4M13 12H4" />
    </Icon>
  );
}

export function LinkIcon({ className }: { className?: string }) {
  return (
    <Icon className={className}>
      <path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7L12 5" />
      <path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7L12 19" />
    </Icon>
  );
}

export function NoLinkIcon() {
  return (
    <Icon>
      <path d="M9 17H7A5 5 0 0 1 7 7M15 7h2a5 5 0 0 1 4 8M8 12h4M3 3l18 18" />
    </Icon>
  );
}

export function ServerIcon() {
  return (
    <Icon>
      <rect x="3" y="4" width="18" height="7" rx="2" />
      <rect x="3" y="13" width="18" height="7" rx="2" />
      <path d="M7 7.5h.01M7 16.5h.01" />
    </Icon>
  );
}

export function RefreshIcon() {
  return (
    <Icon>
      <path d="M20 11a8 8 0 1 0-2.3 6.3M20 4v7h-7" />
    </Icon>
  );
}

export function TrashIcon() {
  return (
    <Icon>
      <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
    </Icon>
  );
}

export function PlayIcon() {
  return (
    <Icon isFilled>
      <path d="M7 4.5v15l12-7.5z" />
    </Icon>
  );
}

export function StopIcon() {
  return (
    <Icon isFilled>
      <rect x="6" y="6" width="12" height="12" rx="1" />
    </Icon>
  );
}

export function EditIcon() {
  return (
    <Icon>
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4zM13 20h8" />
    </Icon>
  );
}

export function MakeFirstIcon() {
  return (
    <Icon>
      <path d="M5 4h14M12 20V9M7 14l5-5 5 5" />
    </Icon>
  );
}
