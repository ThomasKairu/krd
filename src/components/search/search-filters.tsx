'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Slider } from '@/components/ui/slider'
import { X, Filter } from 'lucide-react'
import { cn } from '@/lib/utils'

const propertyTypes = [
  { value: 'APARTMENT', label: 'Apartment' },
  { value: 'HOUSE', label: 'House' },
  { value: 'LAND', label: 'Land' },
  { value: 'OFFICE', label: 'Office' },
  { value: 'RETAIL', label: 'Retail' },
  { value: 'STUDENT', label: 'Student Housing' },
  { value: 'COMMERCIAL', label: 'Commercial' },
]

const propertyStatuses = [
  { value: 'FOR_RENT', label: 'For Rent' },
  { value: 'FOR_SALE', label: 'For Sale' },
]

const bedroomOptions = [1, 2, 3, 4, 5, 6]
const bathroomOptions = [1, 2, 3, 4, 5]

const popularAmenities = [
  'Parking', 'Swimming Pool', 'Gym', 'Security', 'Garden',
  'Balcony', 'Air Conditioning', 'Furnished', 'Pet Friendly',
  'Internet', 'Generator', 'Borehole', 'CCTV', 'Elevator'
]

interface SearchFiltersProps {
  filters: any
  onFiltersChange: (filters: any) => void
  onClearFilters: () => void
  facets?: Record<string, Record<string, number>>
  className?: string
}

export function SearchFilters({
  filters,
  onFiltersChange,
  onClearFilters,
  facets,
  className
}: SearchFiltersProps) {
  const [priceRange, setPriceRange] = useState<[number, number]>([
    filters.minPrice || 0,
    filters.maxPrice || 10000000
  ])

  const handleTypeChange = (type: string, checked: boolean) => {
    const types = filters.type || []
    const newTypes = checked 
      ? [...types, type]
      : types.filter((t: string) => t !== type)
    onFiltersChange({ type: newTypes })
  }

  const handleStatusChange = (status: string, checked: boolean) => {
    const statuses = filters.status || []
    const newStatuses = checked 
      ? [...statuses, status]
      : statuses.filter((s: string) => s !== status)
    onFiltersChange({ status: newStatuses })
  }

  const handleBedroomChange = (bedroom: number, checked: boolean) => {
    const bedrooms = filters.bedrooms || []
    const newBedrooms = checked 
      ? [...bedrooms, bedroom]
      : bedrooms.filter((b: number) => b !== bedroom)
    onFiltersChange({ bedrooms: newBedrooms })
  }

  const handleBathroomChange = (bathroom: number, checked: boolean) => {
    const bathrooms = filters.bathrooms || []
    const newBathrooms = checked 
      ? [...bathrooms, bathroom]
      : bathrooms.filter((b: number) => b !== bathroom)
    onFiltersChange({ bathrooms: newBathrooms })
  }

  const handleAmenityChange = (amenity: string, checked: boolean) => {
    const amenities = filters.amenities || []
    const newAmenities = checked 
      ? [...amenities, amenity]
      : amenities.filter((a: string) => a !== amenity)
    onFiltersChange({ amenities: newAmenities })
  }

  const handlePriceRangeChange = (range: [number, number]) => {
    setPriceRange(range)
    onFiltersChange({
      minPrice: range[0] > 0 ? range[0] : undefined,
      maxPrice: range[1] < 10000000 ? range[1] : undefined,
    })
  }

  const activeFiltersCount = [
    filters.type?.length || 0,
    filters.status?.length || 0,
    filters.bedrooms?.length || 0,
    filters.bathrooms?.length || 0,
    filters.amenities?.length || 0,
    filters.minPrice ? 1 : 0,
    filters.maxPrice ? 1 : 0,
    filters.verified ? 1 : 0,
    filters.featured ? 1 : 0,
  ].reduce((sum, count) => sum + count, 0)

  return (
    <div className={cn('p-4 space-y-6', className)}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4" />
          <h3 className="font-semibold">Filters</h3>
          {activeFiltersCount > 0 && (
            <Badge variant="secondary">{activeFiltersCount}</Badge>
          )}
        </div>
        {activeFiltersCount > 0 && (
          <Button variant="ghost" size="sm" onClick={onClearFilters}>
            Clear All
          </Button>
        )}
      </div>

      {/* Location */}
      <div className="space-y-3">
        <Label>Location</Label>
        <Input
          placeholder="Enter city, neighborhood..."
          value={filters.location || ''}
          onChange={(e) => onFiltersChange({ location: e.target.value })}
        />
      </div>

      <Separator />

      {/* Property Type */}
      <div className="space-y-3">
        <Label>Property Type</Label>
        <div className="space-y-2">
          {propertyTypes.map((type) => (
            <div key={type.value} className="flex items-center space-x-2">
              <Checkbox
                id={`type-${type.value}`}
                checked={filters.type?.includes(type.value) || false}
                onCheckedChange={(checked: boolean) => handleTypeChange(type.value, checked)}
              />
              <Label htmlFor={`type-${type.value}`} className="text-sm font-normal">
                {type.label}
                {facets?.type?.[type.value] && (
                  <span className="ml-2 text-muted-foreground">
                    ({facets.type[type.value]})
                  </span>
                )}
              </Label>
            </div>
          ))}
        </div>
      </div>

      <Separator />

      {/* Property Status */}
      <div className="space-y-3">
        <Label>Property Status</Label>
        <div className="space-y-2">
          {propertyStatuses.map((status) => (
            <div key={status.value} className="flex items-center space-x-2">
              <Checkbox
                id={`status-${status.value}`}
                checked={filters.status?.includes(status.value) || false}
                onCheckedChange={(checked: boolean) => handleStatusChange(status.value, checked)}
              />
              <Label htmlFor={`status-${status.value}`} className="text-sm font-normal">
                {status.label}
                {facets?.status?.[status.value] && (
                  <span className="ml-2 text-muted-foreground">
                    ({facets.status[status.value]})
                  </span>
                )}
              </Label>
            </div>
          ))}
        </div>
      </div>

      <Separator />

      {/* Price Range */}
      <div className="space-y-3">
        <Label>Price Range (KES)</Label>
        <div className="px-2">
          <Slider
            value={priceRange}
            onValueChange={(value: number[]) => handlePriceRangeChange(value as [number, number])}
            max={10000000}
            min={0}
            step={50000}
            className="w-full"
          />
          <div className="flex justify-between text-xs text-muted-foreground mt-2">
            <span>{(priceRange[0]).toLocaleString()}</span>
            <span>{(priceRange[1]).toLocaleString()}</span>
          </div>
        </div>
      </div>

      <Separator />

      {/* Bedrooms */}
      <div className="space-y-3">
        <Label>Bedrooms</Label>
        <div className="grid grid-cols-3 gap-2">
          {bedroomOptions.map((bedroom) => (
            <div key={bedroom} className="flex items-center space-x-2">
              <Checkbox
                id={`bedroom-${bedroom}`}
                checked={filters.bedrooms?.includes(bedroom) || false}
                onCheckedChange={(checked: boolean) => handleBedroomChange(bedroom, checked)}
              />
              <Label htmlFor={`bedroom-${bedroom}`} className="text-sm font-normal">
                {bedroom}+
              </Label>
            </div>
          ))}
        </div>
      </div>

      <Separator />

      {/* Bathrooms */}
      <div className="space-y-3">
        <Label>Bathrooms</Label>
        <div className="grid grid-cols-3 gap-2">
          {bathroomOptions.map((bathroom) => (
            <div key={bathroom} className="flex items-center space-x-2">
              <Checkbox
                id={`bathroom-${bathroom}`}
                checked={filters.bathrooms?.includes(bathroom) || false}
                onCheckedChange={(checked: boolean) => handleBathroomChange(bathroom, checked)}
              />
              <Label htmlFor={`bathroom-${bathroom}`} className="text-sm font-normal">
                {bathroom}+
              </Label>
            </div>
          ))}
        </div>
      </div>

      <Separator />

      {/* Amenities */}
      <div className="space-y-3">
        <Label>Amenities</Label>
        <div className="space-y-2 max-h-40 overflow-y-auto">
          {popularAmenities.map((amenity) => (
            <div key={amenity} className="flex items-center space-x-2">
              <Checkbox
                id={`amenity-${amenity}`}
                checked={filters.amenities?.includes(amenity) || false}
                onCheckedChange={(checked: boolean) => handleAmenityChange(amenity, checked)}
              />
              <Label htmlFor={`amenity-${amenity}`} className="text-sm font-normal">
                {amenity}
              </Label>
            </div>
          ))}
        </div>
      </div>

      <Separator />

      {/* Special Filters */}
      <div className="space-y-3">
        <Label>Special Filters</Label>
        <div className="space-y-2">
          <div className="flex items-center space-x-2">
            <Checkbox
              id="verified"
              checked={filters.verified || false}
              onCheckedChange={(checked: boolean) => onFiltersChange({ verified: checked })}
            />
            <Label htmlFor="verified" className="text-sm font-normal">
              Verified Properties Only
            </Label>
          </div>
          <div className="flex items-center space-x-2">
            <Checkbox
              id="featured"
              checked={filters.featured || false}
              onCheckedChange={(checked: boolean) => onFiltersChange({ featured: checked })}
            />
            <Label htmlFor="featured" className="text-sm font-normal">
              Featured Properties
            </Label>
          </div>
        </div>
      </div>
    </div>
  )
}