import React from "react";
import { Navigate } from "react-router-dom";
import { useStore } from "../../context/StoreContext";
import { withStore } from "../../lib/tenant";
import { HappyCustomers, customerPhotos } from "../../components/store/MeridianParts";

// Every customer photo the vendor uploaded. No photos → nothing to show, go home.
export default function HappyCustomersPage() {
  const { config } = useStore();
  return customerPhotos(config).length ? <HappyCustomers grid /> : <Navigate to={withStore("/")} replace />;
}
