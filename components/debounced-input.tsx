"use client";

import * as React from "react";

import { Input } from "@/components/ui/input";

type DebouncedInputProps = Omit<
  React.ComponentProps<typeof Input>,
  "value" | "onChange"
> & {
  value: string;
  onDebouncedChange: (value: string) => void;
  delay?: number;
};

export function DebouncedInput({
  value,
  onDebouncedChange,
  delay = 400,
  ...props
}: DebouncedInputProps) {
  const [internalValue, setInternalValue] = React.useState(value);
  const [prevValue, setPrevValue] = React.useState(value);

  // Re-sync internal state when the external `value` prop changes (e.g. the
  // "Clear filters" button resets the URL). Adjusting state during render
  // like this — rather than in an effect — avoids an extra render pass.
  if (value !== prevValue) {
    setPrevValue(value);
    setInternalValue(value);
  }

  React.useEffect(() => {
    const handle = setTimeout(() => {
      if (internalValue !== value) {
        onDebouncedChange(internalValue);
      }
    }, delay);
    return () => clearTimeout(handle);
    // Only re-run when the debounced value itself changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [internalValue]);

  return (
    <Input {...props} value={internalValue} onChange={(e) => setInternalValue(e.target.value)} />
  );
}
