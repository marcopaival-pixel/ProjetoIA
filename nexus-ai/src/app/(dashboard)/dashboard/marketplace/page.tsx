import { Header } from "@/components/layout/header";
import { MarketplaceCatalog } from "@/components/marketplace/catalog";

export default function MarketplacePage() {
  return (
    <div className="flex flex-col h-full">
      <Header title="Marketplace" />
      <div className="flex-1 overflow-y-auto p-4 sm:p-6">
        <MarketplaceCatalog />
      </div>
    </div>
  );
}
