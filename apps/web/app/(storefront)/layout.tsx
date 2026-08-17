import type { ReactNode } from "react";
import { StorefrontHeader } from "../../components/storefront/Header";
import { MobileBottomNav } from "../../components/storefront/MobileBottomNav";
import { ContactFooter } from "../../components/storefront/ContactFooter";

export default function StorefrontLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-cream">
      <StorefrontHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-24 md:px-8 md:py-8 md:pb-8">{children}</main>
      <div className="hidden md:block">
        <ContactFooter />
      </div>
      <MobileBottomNav />
    </div>
  );
}
