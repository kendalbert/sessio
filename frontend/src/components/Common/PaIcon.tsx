// Vector redrawn from the circular, diamond-centred PA symbol in the Figma screenshot.
export function PaIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="12" cy="12" r="9.3" />
      <path d="M12 6.8 17.2 12 12 17.2 6.8 12Z" />
    </svg>
  )
}
