"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState, type ComponentProps } from "react";
import { Input } from "@/components/ui/input";

/** A password field with a Show button, so people can check what they typed. */
export function PasswordInput(props: Omit<ComponentProps<typeof Input>, "type">) {
  const [shown, setShown] = useState(false);
  return (
    <div className="relative min-w-0">
      <Input {...props} type={shown ? "text" : "password"} className="pr-26" autoCapitalize="none" spellCheck={false} />
      <button
        type="button"
        onClick={() => setShown(!shown)}
        aria-pressed={shown}
        className="absolute inset-y-1 right-1 flex min-w-22 items-center justify-center gap-1.5 rounded-lg px-3 text-sm font-semibold text-primary hover:bg-accent focus-visible:ring-4 focus-visible:ring-ring/60 focus-visible:outline-none"
      >
        {shown ? <EyeOff className="size-4.5" aria-hidden="true" /> : <Eye className="size-4.5" aria-hidden="true" />}
        {shown ? "Hide" : "Show"}
        {" "}<span className="sr-only">password</span>
      </button>
    </div>
  );
}
