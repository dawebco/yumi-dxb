import HomeHero from "../../components/home/HomeHero";
import HomeStory from "../../components/home/HomeStory";
import HomeAtelier from "../../components/home/HomeAtelier";
import HomeMarquee from "../../components/home/HomeMarquee";
import HomeIntro from "../../components/home/HomeIntro";
import { ScrollProgress } from "../../components/home/Motion";
import HomeCollections from "../../components/home/HomeCollections";
import HomeProductPreview from "../../components/home/HomeProductPreview";
import HomeCampaign from "../../components/home/HomeCampaign";
import RecentlyViewed from "../../components/home/RecentlyViewed";
import "../../styles/yumi-home.css";

export default function Home() {
  return (
    <main className="yumi-home">
      {/* Opening curtain (once per visit) and the reading-progress hairline */}
      <HomeIntro />
      <ScrollProgress />

      {/* 1. Campaign hero: photograph + logo only */}
      <HomeHero />

      {/* 2. The atelier in 3D, then the fitting room: models try on the prints */}
      <HomeAtelier />

      {/* 3. Our story */}
      <HomeStory />

      {/* A slow running line of the brand's words */}
      <HomeMarquee />

      {/* 4. Collections */}
      <HomeCollections />

      {/* 5. Product preview (live catalogue, bag + wishlist) */}
      <HomeProductPreview />

      {/* 6. Campaign */}
      <HomeCampaign />

      {/* 7. Recently viewed (only when the visitor has history) */}
      <RecentlyViewed />
    </main>
  );
}
