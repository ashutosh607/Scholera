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
    bg: "#DDEBF7",
    fg: "#2F3B4B",
  },
  slides: {
    label: "Slides",
    Icon: Presentation,
    bg: "#FFF2D9",
    fg: "#87591B",
  },
  video: {
    label: "Video",
    Icon: Video,
    bg: "#DDEBF7",
    fg: "#2F3B4B",
  },
  code: {
    label: "Code",
    Icon: CodeXml,
    bg: "#E5F1EA",
    fg: "#276749",
  },
  lab: {
    label: "Lab",
    Icon: FlaskConical,
    bg: "#F4F4F4",
    fg: "#2F3B4B",
  },
  reference: {
    label: "Reference",
    Icon: LinkIcon,
    bg: "#F4F4F4",
    fg: "#526176",
  },
};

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
