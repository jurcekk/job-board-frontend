import { RequireLogin } from "@/components/layout/require-login";

/** Everything under /me is for job seekers only. */
export default function Layout({ children }: LayoutProps<"/me">) {
  return <RequireLogin role="USER">{children}</RequireLogin>;
}
