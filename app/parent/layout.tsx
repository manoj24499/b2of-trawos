import OfflineBanner from "@/components/parent/OfflineBanner";

export default function ParentLayout({ children }: { children: React.ReactNode }) {
  return <><OfflineBanner />{children}</>;
}
