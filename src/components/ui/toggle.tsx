import { cn } from "@/lib/utils";

type ToggleProps = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Nome para leitores de ecrã. */
  label: string;
  disabled?: boolean;
};

export const Toggle: React.FC<ToggleProps> = ({ checked, onChange, label, disabled }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    disabled={disabled}
    onClick={() => onChange(!checked)}
    className={cn(
      "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-[1.3px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rede-white disabled:cursor-not-allowed disabled:opacity-40",
      checked ? "border-rede-yellow bg-rede-yellow" : "border-rede-white/60 bg-transparent",
    )}
  >
    <span
      aria-hidden="true"
      className={cn(
        "inline-block size-4 rounded-full transition-transform",
        checked ? "translate-x-[22px] bg-rede-surface" : "translate-x-[3px] bg-rede-white",
      )}
    />
  </button>
);
