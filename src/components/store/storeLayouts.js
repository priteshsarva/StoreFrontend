// Layouts that restyle the WHOLE store, not just the homepage. Each fills the same
// slots; App, the nav bar, product cards, listing and product page use the slot when
// the active layout has one, and keep their default otherwise.
import { activePreset } from "../../lib/tenant";
import { meridianVars, MeridianHeader, MeridianFooter, MeridianCard } from "./MeridianParts";
import MeridianListing from "../../pages/store/MeridianListing";
import MeridianProduct from "../../pages/store/MeridianProduct";
import { amberVars, AmberHeader, AmberFooter, AmberCard } from "./AmberParts";
import AmberListing from "../../pages/store/AmberListing";
import AmberProduct from "../../pages/store/AmberProduct";

const LAYOUTS = {
  meridian: { cls: "mrd", vars: meridianVars, fonts: "Lato:wght@400;700;900", Header: MeridianHeader, Footer: MeridianFooter, Card: MeridianCard, Listing: MeridianListing, Product: MeridianProduct },
  amber: { cls: "amb", vars: amberVars, fonts: "Alexandria:wght@300;400;500;600;700&family=Philosopher:wght@400;700", Header: AmberHeader, Footer: AmberFooter, Card: AmberCard, Listing: AmberListing, Product: AmberProduct },
};

export const storeLayout = (config) => LAYOUTS[activePreset(config)];
