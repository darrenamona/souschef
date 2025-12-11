import React, { useEffect } from "react";

// This component only renders on web builds
export default function MorphCheckbox({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  useEffect(() => {
    // attach ripple click animation once on mount
    const handler = (e: MouseEvent) => {
      const el = (e.currentTarget as HTMLElement).closest(".morph");
      if (!el) return;
      const ripple = document.createElement("span");
      ripple.className = "ripple";
      ripple.style.left = e.offsetX + "px";
      ripple.style.top = e.offsetY + "px";
      el.appendChild(ripple);
      setTimeout(() => ripple.remove(), 600);
    };

    const morphTiles = document.querySelectorAll(".morph");
    morphTiles.forEach((el) => el.addEventListener("click", handler));
    return () => morphTiles.forEach((el) => el.removeEventListener("click", handler));
  }, []);

  return (
    <label className="morph" style={{ cursor: "pointer", padding: 4,            // clickable padding
    borderRadius: 10,      // match the shape
    display: "inline-block" }}>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className="tile">
        <svg
          className="tick"
          viewBox="0 0 24 24"
          fill="none"
          stroke="var(--success)"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M5 12.5 L10 17.5 L19 7.5" />
        </svg>
      </span>
    </label>
  );
}