import type { CSSProperties } from "react";
import spriteSvg from "../assets/sprite.svg?raw";

export type IconName =
  | "arrow-clockwise"
  | "arrow-square-out"
  | "arrow-up"
  | "book-open"
  | "caret-down"
  | "caret-left"
  | "caret-right"
  | "chat-circle"
  | "check"
  | "clock"
  | "code"
  | "copy"
  | "cube"
  | "dots-three"
  | "download-simple"
  | "eye"
  | "file-text"
  | "gear"
  | "image"
  | "info"
  | "link"
  | "lock"
  | "magnifying-glass"
  | "paperclip"
  | "pencil-simple"
  | "plus"
  | "question"
  | "share-network"
  | "sidebar-simple"
  | "sign-out"
  | "sliders-horizontal"
  | "sparkle"
  | "squares-four"
  | "star"
  | "star-fill"
  | "stop-fill"
  | "thumbs-down"
  | "thumbs-up"
  | "trash"
  | "user"
  | "warning"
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
