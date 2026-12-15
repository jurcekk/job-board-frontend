import type { ReactNode } from "react";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return <div className="page-x py-10 sm:py-14">{children}</div>;
}
