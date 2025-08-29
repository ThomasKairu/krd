'use client'

import React from 'react'
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import L from 'leaflet'
import { PropertyCard } from '@/components/properties/property-card'

// Fix for default icon issue with Leaflet and React
const defaultIcon = new L.Icon({
  iconUrl: '/images/marker-icon.png',
  iconRetinaUrl: '/images/marker-icon-2x.png',
  shadowUrl: '/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
})

L.Marker.prototype.options.icon = defaultIcon

function MapViewUpdater({ properties, filters, onFiltersChange }: any) {
  const map = useMap()

  map.on('moveend', () => {
    const bounds = map.getBounds()
    onFiltersChange({
      ...filters,
      bounds: {
        north: bounds.getNorth(),
        south: bounds.getSouth(),
        east: bounds.getEast(),
        west: bounds.getWest(),
      },
    })
  })

  // Fit map to markers when properties change
  React.useEffect(() => {
    const validProperties = properties.filter((p: any) => p.coordinates)
    if (validProperties.length > 0) {
      const bounds = L.latLngBounds(
        validProperties.map((p: any) => [p.coordinates.lat, p.coordinates.lng])
      )
      map.fitBounds(bounds, { padding: [50, 50] })
    }
  }, [properties, map])

  return null
}

export function SearchMap({ properties, loading, filters, onFiltersChange }: any) {
  const center: [number, number] = [-1.286389, 36.817223] // Default to Nairobi

  if (loading) {
    return <div className="h-full w-full bg-muted animate-pulse" />
  }

  return (
    <div className="h-full w-full">
      <MapContainer
        center={center}
        zoom={12}
        scrollWheelZoom={true}
        className="h-full w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapViewUpdater 
          properties={properties} 
          filters={filters} 
          onFiltersChange={onFiltersChange} 
        />
        {properties.map((property: any) =>
          property.coordinates ? (
            <Marker
              key={property.id}
              position={[property.coordinates.lat, property.coordinates.lng]}
            >
              <Popup>
                <div className="w-[300px]">
                  <PropertyCard property={property} showVendorInfo={false} />
                </div>
              </Popup>
            </Marker>
          ) : null
        )}
      </MapContainer>
    </div>
  )
}