import type { CSSProperties } from "react";
import spriteSvg from "../assets/sprite.svg?raw";

export type IconName =
  | "arrow-clockwise"
  | "arrow-square-out"
  | "arrow-up"
  | "arrows-down-up"
  | "bell"
  | "binoculars"
  | "book-open"
  | "calendar-blank"
  | "call-bell"
  | "caret-down"
  | "caret-left"
  | "caret-right"
  | "chat-circle"
  | "check"
  | "clock"
  | "code"
  | "copy"
  | "cube"
  | "desktop"
  | "dots-three"
  | "download-simple"
  | "envelope-open"
  | "eye"
  | "file-text"
  | "folder"
  | "funnel-simple"
  | "gauge"
  | "gear"
  | "git-branch"
  | "globe"
  | "image"
  | "info"
  | "laptop"
  | "lightbulb"
  | "link"
  | "list-bullets"
  | "list-checks"
  | "lock"
  | "magnifying-glass"
  | "moon"
  | "palette"
  | "paperclip"
  | "pencil-simple"
  | "plug"
  | "plus"
  | "push-pin"
  | "push-pin-fill"
  | "question"
  | "shapes"
  | "share-network"
  | "shield"
  | "sidebar"
  | "sidebar-simple"
  | "sign-out"
  | "sliders-horizontal"
  | "sparkle"
  | "squares-four"
  | "stack"
  | "star"
  | "star-fill"
  | "stop-fill"
  | "sun"
  | "sun-horizon"
  | "thumbs-down"
  | "thumbs-up"
  | "trash"
  | "user"
  | "warning"
  | "wrench"
  | "x";

export function IconSprite() {
  return (
    <div
      style={{ position: "absolute", width: 0, height: 0, overflow: "hidden", pointerEvents: "none" }}
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: spriteSvg }}
    />
  );
}

interface IconProps {
  name: IconName;
  size?: number;
  className?: string;
  style?: CSSProperties;
}

export function Icon({ name, size = 16, className = "", style }: IconProps) {
  return (
    <svg
      className={className ? `cds-icon ${className}` : "cds-icon"}
      width={size}
      height={size}
      style={style}
      aria-hidden="true"
    >
      <use href={`#ph-${name}`} />
    </svg>
  );
}

interface SparkIconProps {
  size?: number;
  generating?: boolean;
  className?: string;
  style?: CSSProperties;
}

export function SparkIcon({ size = 20, generating = false, className = "", style }: SparkIconProps) {
  return (
    <svg
      className={className ? `cds-spark-icon ${className}` : "cds-spark-icon"}
      width={size}
      height={size}
      data-state={generating ? "generating" : "idle"}
      style={style}
      aria-hidden="true"
    >
      <use href="#claude-classic-spark" />
    </svg>
  );
}
