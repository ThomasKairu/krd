'use client'

import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useSession } from 'next-auth/react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { 
  Heart, 
  MapPin, 
  Bed, 
  Bath, 
  Square, 
  Eye, 
  Phone,
  MessageCircle,
  Star,
  Verified,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'

interface PropertyCardProps {
  property: {
    id: string
    slug: string
    title: string
    description?: string
    type: string
    status: string
    price: number
    currency: string
    bedrooms?: number
    bathrooms?: number
    sizeSqm?: number
    location?: {
      city?: string
      neighborhood?: string
    }
    vendor?: {
      name?: string
      avatar?: string
      phone?: string
    }
    agency?: {
      name?: string
      logoUrl?: string
    }
    images?: string[]
    isVerified: boolean
    isFeatured: boolean
    viewCount: number
    createdAt: string
  }
  showVendorInfo?: boolean
  className?: string
}

export function PropertyCard({ property, showVendorInfo = true, className }: PropertyCardProps) {
  const { data: session } = useSession()
  const [isFavorited, setIsFavorited] = useState(false)
  const [isToggling, setIsToggling] = useState(false)
  const [currentImageIndex, setCurrentImageIndex] = useState(0)

  const formatPrice = (price: number, currency: string) => {
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency: currency === 'KES' ? 'KES' : 'USD',
      minimumFractionDigits: 0,
    }).format(price / 100)
  }

  const handleToggleFavorite = async () => {
    if (!session) {
      toast.error('Please sign in to save favorites')
      return
    }

    setIsToggling(true)
    try {
      const response = await fetch('/api/favorites', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ propertyId: property.id }),
      })

      if (!response.ok) throw new Error('Failed to toggle favorite')

      const { favorited } = await response.json()
      setIsFavorited(favorited)
      toast.success(favorited ? 'Added to favorites' : 'Removed from favorites')
    } catch (error) {
      toast.error('Failed to update favorites')
    } finally {
      setIsToggling(false)
    }
  }

  const handleWhatsAppContact = () => {
    if (property.vendor?.phone) {
      const message = `Hi! I'm interested in your property: ${property.title}. Can you provide more details?`
      const whatsappUrl = `https://wa.me/${property.vendor.phone.replace(/^\+/, '')}?text=${encodeURIComponent(message)}`
      window.open(whatsappUrl, '_blank')
    }
  }

  const mainImage = property.images?.[currentImageIndex] || '/images/property-placeholder.jpg'
  const hasMultipleImages = property.images && property.images.length > 1

  return (
    <Card className={cn('property-card overflow-hidden', className)}>
      {/* Image Section */}
      <div className="relative aspect-[4/3] overflow-hidden">
        <Image
          src={mainImage}
          alt={property.title}
          fill
          className="object-cover transition-transform duration-300 group-hover:scale-105"
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
        />
        
        {/* Badges */}
        <div className="absolute top-3 left-3 flex flex-wrap gap-2">
          <Badge className={cn(
            'property-badge text-xs',
            property.status === 'FOR_RENT' ? 'property-badge-rent' : 'property-badge-sale'
          )}>
            {property.status === 'FOR_RENT' ? 'For Rent' : 'For Sale'}
          </Badge>
          
          {property.isFeatured && (
            <Badge className="property-badge property-badge-featured">
              <Star className="w-3 h-3 mr-1" />
              Featured
            </Badge>
          )}
          
          {property.isVerified && (
            <Badge variant="secondary" className="text-xs">
              <Verified className="w-3 h-3 mr-1" />
              Verified
            </Badge>
          )}
        </div>

        {/* Favorite Button */}
        <Button
          variant="ghost"
          size="sm"
          className="absolute top-3 right-3 h-8 w-8 rounded-full bg-background/80 backdrop-blur-sm p-0 hover:bg-background"
          onClick={handleToggleFavorite}
          disabled={isToggling}
        >
          <Heart className={cn(
            'h-4 w-4 transition-colors',
            isFavorited ? 'fill-red-500 text-red-500' : 'text-muted-foreground'
          )} />
        </Button>

        {/* Image Navigation */}
        {hasMultipleImages && (
          <>
            <div className="absolute bottom-3 left-1/2 transform -translate-x-1/2 flex gap-1">
              {property.images!.map((_, index) => (
                <button
                  key={index}
                  className={cn(
                    'w-2 h-2 rounded-full transition-colors',
                    index === currentImageIndex ? 'bg-white' : 'bg-white/50'
                  )}
                  onClick={() => setCurrentImageIndex(index)}
                />
              ))}
            </div>
            
            <div className="absolute bottom-3 right-3 px-2 py-1 bg-black/50 rounded text-white text-xs">
              {currentImageIndex + 1}/{property.images!.length}
            </div>
          </>
        )}

        {/* View Count */}
        <div className="absolute bottom-3 left-3 flex items-center gap-1 px-2 py-1 bg-black/50 rounded text-white text-xs">
          <Eye className="w-3 h-3" />
          {property.viewCount}
        </div>
      </div>

      <CardContent className="p-4">
        {/* Price & Type */}
        <div className="flex items-center justify-between mb-2">
          <div className="text-2xl font-bold text-primary">
            {formatPrice(property.price, property.currency)}
            {property.status === 'FOR_RENT' && (
              <span className="text-sm font-normal text-muted-foreground">/month</span>
            )}
          </div>
          <Badge variant="outline" className="text-xs">
            {property.type.charAt(0) + property.type.slice(1).toLowerCase()}
          </Badge>
        </div>

        {/* Title */}
        <Link href={`/listings/${property.slug}`}>
          <h3 className="font-semibold text-lg mb-2 hover:text-primary transition-colors line-clamp-2">
            {property.title}
          </h3>
        </Link>

        {/* Location */}
        {property.location && (
          <div className="flex items-center text-muted-foreground mb-3">
            <MapPin className="w-4 h-4 mr-1 flex-shrink-0" />
            <span className="text-sm truncate">
              {property.location.neighborhood && property.location.city
                ? `${property.location.neighborhood}, ${property.location.city}`
                : property.location.neighborhood || property.location.city}
            </span>
          </div>
        )}

        {/* Property Details */}
        <div className="flex items-center gap-4 mb-4 text-sm text-muted-foreground">
          {property.bedrooms !== null && property.bedrooms !== undefined && (
            <div className="flex items-center gap-1">
              <Bed className="w-4 h-4" />
              <span>{property.bedrooms} bed{property.bedrooms !== 1 ? 's' : ''}</span>
            </div>
          )}
          {property.bathrooms !== null && property.bathrooms !== undefined && (
            <div className="flex items-center gap-1">
              <Bath className="w-4 h-4" />
              <span>{property.bathrooms} bath{property.bathrooms !== 1 ? 's' : ''}</span>
            </div>
          )}
          {property.sizeSqm && (
            <div className="flex items-center gap-1">
              <Square className="w-4 h-4" />
              <span>{property.sizeSqm.toLocaleString()} m²</span>
            </div>
          )}
        </div>

        {/* Vendor Info */}
        {showVendorInfo && (property.vendor || property.agency) && (
          <div className="flex items-center justify-between pt-3 border-t">
            <div className="flex items-center gap-2">
              <Avatar className="h-8 w-8">
                <AvatarImage 
                  src={property.agency?.logoUrl || property.vendor?.avatar} 
                  alt={property.agency?.name || property.vendor?.name} 
                />
                <AvatarFallback>
                  {(property.agency?.name || property.vendor?.name || 'A').charAt(0)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="text-sm font-medium truncate">
                  {property.agency?.name || property.vendor?.name}
                </p>
                <p className="text-xs text-muted-foreground">
                  {property.agency ? 'Agency' : 'Agent'}
                </p>
              </div>
            </div>

            {/* Contact Buttons */}
            <div className="flex gap-2">
              {property.vendor?.phone && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleWhatsAppContact}
                  className="px-3"
                >
                  <MessageCircle className="w-4 h-4" />
                </Button>
              )}
              <Button asChild size="sm">
                <Link href={`/listings/${property.slug}`}>
                  View Details
                </Link>
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}