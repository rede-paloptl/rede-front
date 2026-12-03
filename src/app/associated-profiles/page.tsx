import type { Metadata } from "next";
import Footer from "@/components/Footer";
import { TopBar } from "@/components/TopBar";
import { AssociatedProfiles } from "@/components/associated-profiles/AssociatedProfiles";

export const metadata: Metadata = {
  title: "Perfis Associados",
  robots: { index: false, follow: false },
};

export default function AssociatedProfilesPage() {
  return (
    <main className="min-h-dvh bg-rede-bg">
      <TopBar />
      <AssociatedProfiles />
      <Footer />
    </main>
  );
}
