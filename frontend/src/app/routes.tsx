import { createBrowserRouter } from "react-router";
import { RootLayout } from "./components/layout/RootLayout";
import { Home } from "./pages/Home";
import { Animals } from "./pages/Animals";
import { Visit } from "./pages/Visit";
import { ZooMap } from "./pages/ZooMap";
import { Contact } from "./pages/Contact";
import { Privacy } from "./pages/Privacy";
import { Terms } from "./pages/Terms";
import { NotFound } from "./pages/NotFound";
import { Redes } from "./pages/Redes";
import { AdminLayout } from "./pages/admin/AdminLayout";
import { AdminDashboard } from "./pages/admin/AdminDashboard";
import { AdminAnimals } from "./pages/admin/AdminAnimals";
import { AdminUsers } from "./pages/admin/AdminUsers";
import { AdminEnclosures } from "./pages/admin/AdminEnclosures";
import { AdminHome } from "./pages/admin/AdminHome";
import { AdminDocuments } from "./pages/admin/AdminDocuments";
import { Login } from "./pages/Login";
import { PasswordRecovery } from "./pages/PasswordRecovery";
import { SpeciesDetail } from "./pages/SpeciesDetail";
import { AboutUs } from "./pages/AboutUs";
import { EthicsCommittee } from "./pages/EthicsCommittee";

export const router = createBrowserRouter([
  {
    path: "/especie/:idOrSlug",
    Component: SpeciesDetail,
  },
  {
    path: "/especies/:idOrSlug",
    Component: SpeciesDetail,
  },
  {
    path: "/animales/:idOrSlug",
    Component: SpeciesDetail,
  },
  {
    path: "/redes",
    Component: Redes,
  },
  {
    path: "/links",
    Component: Redes,
  },
  {
    path: "/login",
    Component: Login,
  },
  {
    path: "/recuperar-cuenta",
    Component: PasswordRecovery,
  },
  {
    path: "/admin",
    Component: AdminLayout,
    children: [
      { index: true, Component: AdminDashboard },
      { path: "inicio", Component: AdminHome },
      { path: "recintos", Component: AdminEnclosures },
      { path: "animales", Component: AdminAnimals },
      { path: "usuarios", Component: AdminUsers },
      { path: "documentos", Component: AdminDocuments },
    ],
  },
  {
    path: "/",
    Component: RootLayout,
    children: [
      { index: true, Component: Home },
      { path: "animales", Component: Animals },
      { path: "especies", Component: Animals },
      { path: "nosotros", Component: AboutUs },
      { path: "quienes-somos", Component: AboutUs },
      { path: "comite-de-etica", Component: EthicsCommittee },
      { path: "codigo-de-etica", Component: EthicsCommittee },
      { path: "CodigoDeEtica", Component: EthicsCommittee },
      { path: "carr_video", Component: EthicsCommittee },
      { path: "visita", Component: Visit },
      { path: "mapa", Component: ZooMap },
      { path: "contacto", Component: Contact },
      { path: "privacidad", Component: Privacy },
      { path: "terminos", Component: Terms },
      { path: "*", Component: NotFound },
    ],
  },
]);

if (import.meta.hot) {
  import.meta.hot.invalidate();
}
