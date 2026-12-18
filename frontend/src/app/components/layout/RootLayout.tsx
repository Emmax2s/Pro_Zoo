import { useEffect, useLayoutEffect } from "react";
import { Outlet, useLocation } from "react-router";
import { Navigation } from "./Navigation";
import { Footer } from "./Footer";
import { recordGeneralVisit } from "../../services/analytics";
import { PublicChatButton } from "../PublicChatButton";
import { initGlobalScrollReveal } from "../ui/RevealOnScroll";
import { scrollToTopInstant } from "../../utils/scrollToTop";

export function RootLayout() {
  const location = useLocation();

  useEffect(() => {
    recordGeneralVisit();
  }, []);

  useLayoutEffect(() => {
    if (!location.hash) {
      scrollToTopInstant();
    }
  }, [location.pathname, location.hash]);

  useEffect(() => {
    // Re-initialize smooth 60fps scroll reveal when route changes
    const timer = setTimeout(() => {
      initGlobalScrollReveal();
    }, 60);
    return () => clearTimeout(timer);
  }, [location.pathname]);

  return (
    <div className="app-shell min-h-screen flex flex-col">
      <Navigation />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <PublicChatButton />
    </div>
  );
}
