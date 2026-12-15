import { RequireLogin } from "@/components/layout/require-login";

/** Everything under /hiring is for companies only. */
export default function Layout({ children }: LayoutProps<"/hiring">) {
  return <RequireLogin role="COMPANY">{children}</RequireLogin>;
}
