import type { ReactNode } from "react";
import { Icon } from "./AppIcon";
import { startWindowResize } from "../lib/window";

export function PanelShell({
  toolbar,
  children,
  footer,
}: {
  toolbar: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[#0D0D0D] anim-slide-up">
      <div className="flex items-center justify-between gap-3 px-5 pb-2 pt-5">{toolbar}</div>
      <div className="flex-1 overflow-y-auto px-8 pb-10 pt-6">{children}</div>
      {footer && (
        <div className="flex items-center justify-between border-t border-white/[0.06] px-8 py-3 text-[11px] text-[#FFFFFF]/30">
          {footer}
        </div>
      )}
    </div>
  );
}

export function ToolbarTitle({
  icon,
  label,
  badge,
}: {
  icon: string;
  label: string;
  badge?: ReactNode;
}) {
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/[0.10] text-[#FF6200]">
        <Icon icon={icon} className="size-[16px]" />
      </span>
      <span className="truncate text-[13px] font-medium text-[#FFFFFF]/90">{label}</span>
      {badge !== undefined && (
        <span className="flex h-6 min-w-6 shrink-0 items-center justify-center rounded-md border border-white/[0.10] px-1.5 text-[11px] tabular-nums text-[#FFFFFF]/45">
          {badge}
        </span>
      )}
    </div>
  );
}

export function SidebarToggleIcon({ open }: { open: boolean }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="4" width="18" height="16" rx="3.5" />
      <line x1="9" y1="4" x2="9" y2="20" />
      {open && (
        <rect x="4.5" y="5.5" width="3.4" height="13" rx="1.7" fill="currentColor" stroke="none" opacity="0.45" />
      )}
    </svg>
  );
}

export function SideRow({
  icon,
  label,
  active = false,
  onClick,
  iconClassName,
  trailing,
}: {
  icon: string;
  label: string;
  active?: boolean;
  onClick: () => void;
  iconClassName?: string;
  trailing?: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={`group flex h-9 w-full cursor-pointer items-center gap-2.5 rounded-lg border-0 px-3 text-left text-[14px] transition-colors ${
        active
          ? "bg-white/[0.06] text-[#FFFFFF]"
          : "bg-transparent text-[#FFFFFF]/80 hover:bg-white/[0.04] hover:text-[#FFFFFF]"
      }`}
    >
      <Icon
        icon={icon}
        className={`size-[17px] shrink-0 transition-colors ${
          iconClassName ?? (active ? "text-[#FF6200]" : "text-[#FFFFFF]/55 group-hover:text-[#FFFFFF]/80")
        }`}
      />
      <span className="flex-1 truncate">{label}</span>
      {trailing}
    </button>
  );
}

export function ResizeHandles() {
  return (
    <>
      <div onMouseDown={(e) => startWindowResize(e, "North")} className="fixed left-3 right-3 top-0 z-50 h-1.5 cursor-ns-resize" />
      <div onMouseDown={(e) => startWindowResize(e, "South")} className="fixed bottom-0 left-3 right-3 z-50 h-1.5 cursor-ns-resize" />
      <div onMouseDown={(e) => startWindowResize(e, "West")} className="fixed bottom-3 left-0 top-3 z-50 w-1.5 cursor-ew-resize" />
      <div onMouseDown={(e) => startWindowResize(e, "East")} className="fixed bottom-3 right-0 top-3 z-50 w-1.5 cursor-ew-resize" />
      <div onMouseDown={(e) => startWindowResize(e, "NorthWest")} className="fixed left-0 top-0 z-50 size-3 cursor-nwse-resize" />
      <div onMouseDown={(e) => startWindowResize(e, "NorthEast")} className="fixed right-0 top-0 z-50 size-3 cursor-nesw-resize" />
      <div onMouseDown={(e) => startWindowResize(e, "SouthWest")} className="fixed bottom-0 left-0 z-50 size-3 cursor-nesw-resize" />
      <div onMouseDown={(e) => startWindowResize(e, "SouthEast")} className="fixed bottom-0 right-0 z-50 size-3 cursor-nwse-resize" />
    </>
  );
}
