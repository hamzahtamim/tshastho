import type { Metadata } from "next";
export const metadata: Metadata = { title: "Blood Bank", description: "Find blood donors and blood banks in Bangladesh. In an emergency call 999 first." };
export default function Layout({children}:{children:React.ReactNode}){return <>{children}</>}
