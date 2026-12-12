"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

export type SettingOption<T extends string> = {
  value: T;
  label: string;
  /** Shown under the label inside the open list. */
  description?: string;
  lang?: string;
};

/**
 * A quiet dropdown for a settings row, ChatGPT style: the current choice and a caret, with a
 * border only on hover and focus. The list can explain each option.
 */
export function SettingSelect<T extends string>({
  id,
  value,
  options,
  onChange,
  disabled,
  className,
}: {
  id?: string;
  value: T;
  options: SettingOption<T>[];
  onChange: (v: T) => void;
  disabled?: boolean;
  className?: string;
}) {
  const current = options.find((o) => o.value === value);
  return (
    <Select value={value} onValueChange={(v) => onChange(v as T)} disabled={disabled}>
      <SelectTrigger
        id={id}
        className={cn(
          // The caret lines up with the right edge of the other rows' controls.
          "-mr-2.5 h-8 w-auto justify-end gap-1.5 rounded-full border-transparent bg-transparent px-2.5 text-base shadow-none hover:bg-muted data-[state=open]:bg-muted dark:bg-transparent dark:hover:bg-muted",
          className,
        )}
      >
        <SelectValue>
          <span lang={current?.lang}>{current?.label}</span>
        </SelectValue>
      </SelectTrigger>
      <SelectContent align="end" position="popper" className="scrollbar-thin max-h-80 min-w-56">
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value} className="py-2">
            <span className="flex flex-col">
              <span lang={o.lang}>{o.label}</span>
              {o.description ? (
                <span className="text-sm text-muted-foreground">{o.description}</span>
              ) : null}
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
