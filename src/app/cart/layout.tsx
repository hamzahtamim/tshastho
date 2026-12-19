import type { Metadata } from "next";
export const metadata: Metadata = { title: "My Cart", description: "Your medicine cart on Tshastho." };
export default function Layout({children}:{children:React.ReactNode}){return <>{children}</>}
