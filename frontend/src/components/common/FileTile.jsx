import {
  FileText,
  Presentation,
  Video,
  CodeXml,
  FlaskConical,
  Link as LinkIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

const FILE_TYPE_META = {
  pdf: {
    label: "PDF",
    Icon: FileText,
    bg: "#F3E0D4",
    fg: "#A5482D",
  },
  slides: {
    label: "Slides",
    Icon: Presentation,
    bg: "#F4E8CD",
    fg: "#79591C",
  },
  video: {
    label: "Video",
    Icon: Video,
    bg: "#E2E8F0",
    fg: "#415875",
  },
  code: {
    label: "Code",
    Icon: CodeXml,
    bg: "#DCE8E2",
    fg: "#355E58",
  },
  lab: {
    label: "Lab",
    Icon: FlaskConical,
    bg: "#E8DFD2",
    fg: "#70563D",
  },
  reference: {
    label: "Reference",
    Icon: LinkIcon,
    bg: "#E6E2DD",
    fg: "#5B554F",
  },
};

export function getFileTypeLabel(type) {
  return FILE_TYPE_META[type]?.label || "File";
}

export function FileTile({ type = "pdf", size = "md", className }) {
  const meta = FILE_TYPE_META[type] || FILE_TYPE_META.pdf;
  const { Icon, bg, fg, label } = meta;

  const dimensions =
    size === "sm"
      ? "h-8 w-8"
      : size === "lg"
      ? "h-11 w-11"
      : "h-9 w-9";

  const iconSize = size === "lg" ? "h-5 w-5" : "h-[18px] w-[18px]";

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-[var(--radius-sm)]",
        dimensions,
        className
      )}
      style={{ backgroundColor: bg, color: fg }}
      aria-hidden="true"
      title={label}
    >
      <Icon className={iconSize} strokeWidth={1.85} />
    </span>
  );
}
