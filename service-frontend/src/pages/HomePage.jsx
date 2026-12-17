import { HeroSection } from '../components/home/HeroSection';
import { ServicesOverview } from '../components/home/ServicesOverview';
import { FeaturedPartsCarousel } from '../components/home/FeaturedPartsCarousel';
import { HowItWorks } from '../components/home/HowItWorks';

export function HomePage() {
  return (
    <>
      <HeroSection />
      <ServicesOverview />
      <FeaturedPartsCarousel />
      <HowItWorks />
    </>
  );
}
