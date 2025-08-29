import { HeroSection } from '@/components/home/hero-section'
import { FeaturedProperties } from '@/components/home/featured-properties'
import { SearchSection } from '@/components/home/search-section'
import { StatsSection } from '@/components/home/stats-section'
import { TestimonialsSection } from '@/components/home/testimonials-section'
import { CTASection } from '@/components/home/cta-section'
import { BlogSection } from '@/components/home/blog-section'

export default function HomePage() {
  return (
    <div className="flex flex-col">
      <HeroSection />
      <SearchSection />
      <FeaturedProperties />
      <StatsSection />
      <TestimonialsSection />
      <BlogSection />
      <CTASection />
    </div>
  )
}
