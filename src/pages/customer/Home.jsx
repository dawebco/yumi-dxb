import Hero from "../../components/customer/Hero";
import MarqueeTicker from "../../components/customer/MarqueeTicker";
import CategoriesSection from "../../components/customer/CategoriesSection";
import BestSellers from "../../components/customer/BestSellers";
import EditorialStoryBanner from "../../components/customer/EditorialStoryBanner";
import RecentlyViewed from "../../components/home/RecentlyViewed";

export default function Home() {
  return (
    <main className="bg-white text-neutral-900 selection:bg-black selection:text-white overflow-x-hidden">
      {/* 1. Editorial Hero */}
      <Hero />

      {/* 2. Black Marquee Running Ticker */}
      <MarqueeTicker />

      {/* 3. Categories 4-Column Showcase */}
      <CategoriesSection />

      {/* 4. Best Sellers Showcase (single instance) */}
      <BestSellers />

      {/* 5. Editorial Philosophy Story Banner */}
      <EditorialStoryBanner />

      {/* 6. Recently Viewed Products */}
      <RecentlyViewed />
    </main>
  );
}
