import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
export const metadata: Metadata = pageMeta("Find Doctors in Bangladesh", "Search doctors by specialty and district across Bangladesh; book video and in-person consultations on Tshastho.", "/doctors");
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</>; }
