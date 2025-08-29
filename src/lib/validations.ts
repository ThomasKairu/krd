import { z } from 'zod'

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
})

export const propertySchema = z.object({
  title: z.string().min(10, 'Title must be at least 10 characters').max(200),
  description: z.string().min(50, 'Description must be at least 50 characters'),
  type: z.enum(['APARTMENT', 'HOUSE', 'LAND', 'OFFICE', 'RETAIL', 'STUDENT', 'COMMERCIAL']),
  status: z.enum(['FOR_RENT', 'FOR_SALE']),
  price: z.number().positive('Price must be positive'),
  currency: z.string().default('KES'),
  bedrooms: z.number().min(0).optional(),
  bathrooms: z.number().min(0).optional(),
  sizeSqm: z.number().positive().optional(),
  amenities: z.array(z.string()).default([]),
  yearBuilt: z.number().min(1900).max(new Date().getFullYear()).optional(),
  locationId: z.string().cuid(),
  coordinates: z.string().optional(),
})

export const leadSchema = z.object({
  propertyId: z.string().cuid(),
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  phone: z.string().min(10, 'Phone number must be at least 10 digits').optional(),
  message: z.string().min(10, 'Message must be at least 10 characters'),
})

export const searchSchema = z.object({
  query: z.string().optional(),
  type: z.enum(['APARTMENT', 'HOUSE', 'LAND', 'OFFICE', 'RETAIL', 'STUDENT', 'COMMERCIAL']).optional(),
  status: z.enum(['FOR_RENT', 'FOR_SALE']).optional(),
  minPrice: z.number().min(0).optional(),
  maxPrice: z.number().min(0).optional(),
  bedrooms: z.number().min(0).optional(),
  bathrooms: z.number().min(0).optional(),
  amenities: z.array(z.string()).optional(),
  location: z.string().optional(),
  bounds: z.object({
    north: z.number(),
    south: z.number(),
    east: z.number(),
    west: z.number(),
  }).optional(),
  sort: z.enum(['newest', 'oldest', 'price_asc', 'price_desc', 'distance']).default('newest'),
  page: z.number().min(1).default(1),
  limit: z.number().min(1).max(50).default(20),
})

export const subscriptionSchema = z.object({
  planId: z.string().cuid(),
  paymentMethod: z.enum(['stripe', 'mpesa']),
})

export const boostSchema = z.object({
  propertyId: z.string().cuid(),
  days: z.number().min(1).max(30).default(7),
})

// Helper function to validate RBAC
export function hasPermission(userRole: string, requiredRole: string): boolean {
  const roleHierarchy = ['VISITOR', 'VENDOR', 'STAFF', 'ADMIN']
  const userRoleIndex = roleHierarchy.indexOf(userRole)
  const requiredRoleIndex = roleHierarchy.indexOf(requiredRole)
  
  return userRoleIndex >= requiredRoleIndex
}