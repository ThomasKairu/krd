'use client'

import { Card, CardContent } from '@/components/ui/card'
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from '@/components/ui/carousel'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Star } from 'lucide-react'

const testimonials = [
  {
    name: 'Jane Doe',
    role: 'Home Buyer, Nairobi',
    avatar: '/images/avatars/jane.jpg',
    rating: 5,
    testimonial: 'Finding our dream home in Nairobi was so easy with this platform. The verified listings and responsive agents made all the difference. Highly recommended!',
  },
  {
    name: 'John Smith',
    role: 'Property Agent, Mombasa',
    avatar: '/images/avatars/john.jpg',
    rating: 5,
    testimonial: 'As an agent, this platform has been a game-changer. I get qualified leads daily, and the dashboard makes managing my listings a breeze.',
  },
  {
    name: 'David Kimani',
    role: 'Land Investor, Nakuru',
    avatar: '/images/avatars/david.jpg',
    rating: 5,
    testimonial: 'The variety of land listings is impressive. I found the perfect plot for my investment project within weeks. The process was smooth and transparent.',
  },
  {
    name: 'Aisha Omar',
    role: 'Renting in Kilimani',
    avatar: '/images/avatars/aisha.jpg',
    rating: 4,
    testimonial: 'Great selection of apartments for rent. The map search feature was particularly useful for finding a place close to my workplace.',
  },
]

export function TestimonialsSection() {
  return (
    <section className="py-20 bg-background">
      <div className="container mx-auto px-4">
        <div className="mb-12 text-center">
          <h2 className="mb-4 font-heading text-4xl font-bold">
            What Our Users Say
          </h2>
          <p className="mx-auto max-w-2xl text-lg text-muted-foreground">
            Hear from happy home buyers, renters, and agents who have found
            success on our platform.
          </p>
        </div>

        <Carousel
          opts={{
            align: 'start',
            loop: true,
          }}
          className="w-full"
        >
          <CarouselContent>
            {testimonials.map((testimonial, index) => (
              <CarouselItem key={index} className="md:basis-1/2 lg:basis-1/3">
                <div className="p-4">
                  <Card>
                    <CardContent className="flex flex-col items-center text-center p-8">
                      <Avatar className="w-20 h-20 mb-4">
                        <AvatarImage src={testimonial.avatar} alt={testimonial.name} />
                        <AvatarFallback>{testimonial.name.charAt(0)}</AvatarFallback>
                      </Avatar>
                      <h3 className="font-semibold text-lg">{testimonial.name}</h3>
                      <p className="text-sm text-muted-foreground mb-2">{testimonial.role}</p>
                      <div className="flex items-center mb-4">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`h-5 w-5 ${
                              i < testimonial.rating
                                ? 'text-amber-400 fill-amber-400'
                                : 'text-muted-foreground/50'
                            }`}
                          />
                        ))}
                      </div>
                      <p className="text-muted-foreground text-balance">
                        "{testimonial.testimonial}"
                      </p>
                    </CardContent>
                  </Card>
                </div>
              </CarouselItem>
            ))}
          </CarouselContent>
          <CarouselPrevious className="hidden md:flex" />
          <CarouselNext className="hidden md:flex" />
        </Carousel>
      </div>
    </section>
  )
}