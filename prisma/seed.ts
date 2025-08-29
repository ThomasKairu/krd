import { PrismaClient, Role, PropertyType, PropertyStatus, PlanInterval, KycStatus } from '@prisma/client'
import { hash } from 'bcryptjs'
import slugify from 'slugify'

const prisma = new PrismaClient()

// Sample data for seeding
const nairobiBounds = {
  north: -1.16,
  south: -1.45,
  east: 37.1,
  west: 36.6,
}

const locations = [
  { name: 'Kilimani', lat: -1.2921, lng: 36.7851, admin1: 'Nairobi', city: 'Nairobi' },
  { name: 'Westlands', lat: -1.2676, lng: 36.8108, admin1: 'Nairobi', city: 'Nairobi' },
  { name: 'Karen', lat: -1.3197, lng: 36.6856, admin1: 'Nairobi', city: 'Nairobi' },
  { name: 'Lavington', lat: -1.2833, lng: 36.7667, admin1: 'Nairobi', city: 'Nairobi' },
  { name: 'Runda', lat: -1.2167, lng: 36.7833, admin1: 'Nairobi', city: 'Nairobi' },
  { name: 'Kileleshwa', lat: -1.2833, lng: 36.7833, admin1: 'Nairobi', city: 'Nairobi' },
  { name: 'South B', lat: -1.3167, lng: 36.8333, admin1: 'Nairobi', city: 'Nairobi' },
  { name: 'South C', lat: -1.3333, lng: 36.8333, admin1: 'Nairobi', city: 'Nairobi' },
  { name: 'Donholm', lat: -1.2833, lng: 36.8833, admin1: 'Nairobi', city: 'Nairobi' },
  { name: 'Embakasi', lat: -1.3167, lng: 36.8833, admin1: 'Nairobi', city: 'Nairobi' },
  { name: 'Thika Road', lat: -1.2167, lng: 36.8833, admin1: 'Nairobi', city: 'Nairobi' },
  { name: 'Ngong Road', lat: -1.3, lng: 36.73, admin1: 'Nairobi', city: 'Nairobi' },
]

const amenitiesList = [
  'Parking', 'Swimming Pool', 'Gym', 'Security', 'Garden',
  'Balcony', 'Air Conditioning', 'Furnished', 'Pet Friendly',
  'Internet', 'Generator', 'Borehole', 'CCTV', 'Elevator',
  'Backup Water', 'Gated Community', 'Playground', 'Clubhouse',
  'Shopping Center', 'Hospital Nearby', 'School Nearby', 'Public Transport'
]

const propertyTitles = {
  APARTMENT: [
    'Modern 2-Bedroom Apartment with City Views',
    'Luxury Furnished Studio in Prime Location',
    'Spacious 3-Bedroom Family Apartment',
    'Executive 1-Bedroom with Balcony',
    'Contemporary 4-Bedroom Penthouse',
    'Cozy Studio Apartment Near CBD',
    'Elegant 2-Bedroom with Swimming Pool Access',
    'Brand New 3-Bedroom in Gated Community',
    'Fully Furnished Executive Apartment',
    'Affordable 1-Bedroom Starter Home'
  ],
  HOUSE: [
    'Beautiful 4-Bedroom Family Home with Garden',
    'Luxury 5-Bedroom Villa in Exclusive Estate',
    'Charming 3-Bedroom Bungalow with Pool',
    'Modern 6-Bedroom Mansion with Staff Quarters',
    'Cozy 2-Bedroom Cottage in Quiet Neighborhood',
    'Executive 4-Bedroom Townhouse',
    'Spacious 5-Bedroom Colonial Style Home',
    'Contemporary 3-Bedroom with Double Garage',
    'Traditional 4-Bedroom Maisonette',
    'Stunning 7-Bedroom Estate Home'
  ],
  LAND: [
    'Prime Residential Plot Ready for Development',
    '2-Acre Commercial Land on Main Road',
    'Quarter Acre Plot in Developing Area',
    '5-Acre Agricultural Land with Water',
    'Corner Plot in Established Neighborhood',
    'Half-Acre Plot with Approved Plans',
    '10-Acre Ranch Land with Stunning Views',
    'Commercial Plot Near Shopping Center',
    'Residential Plot in Gated Community',
    '1-Acre Plot with Existing Foundation'
  ],
  OFFICE: [
    'Modern Open Plan Office Space',
    'Executive Suite in Premium Building',
    'Flexible Co-working Space Available',
    'Corner Office with Parking Included',
    'Serviced Office with Reception',
    'Large Office Floor for Corporate Use',
    'Small Office Perfect for Startup',
    'Medical Suite with Specialized Layout',
    'Retail Office Space on Ground Floor',
    'Creative Studio Space with Natural Light'
  ],
  RETAIL: [
    'High-Traffic Retail Space in Shopping Mall',
    'Street-Front Shop with Large Display Windows',
    'Pop-up Shop Location in Busy Area',
  ],
  STUDENT: [
    'Modern Student Hostel near Campus',
    'Shared Student Apartment with Amenities',
    'Single Room for Student Accommodation',
  ],
  COMMERCIAL: [
    'Large Warehouse with Office Space',
    'Multi-Purpose Commercial Building',
    'Restaurant Space with Fully-Fitted Kitchen',
  ],
}

const propertyDescriptions = {
  APARTMENT: [
    'This stunning apartment features modern finishes throughout, with an open-plan living area that seamlessly flows to a private balcony. The kitchen boasts granite countertops and stainless steel appliances. Master bedroom includes an en-suite bathroom and built-in wardrobes.',
    'Located in the heart of the city, this apartment offers convenience and luxury. Premium amenities include 24/7 security, backup generator, and high-speed internet. Perfect for young professionals or small families.',
    'Spacious and bright apartment with excellent natural light. Features include hardwood floors, modern fixtures, and a fully equipped kitchen. Building amenities include swimming pool, gym, and secure parking.',
  ],
  HOUSE: [
    'This family home sits on a generous plot with mature gardens and fruit trees. The house features a formal lounge, family room, modern kitchen with pantry, and separate staff quarters. Double garage and ample parking.',
    'Elegant home in a prestigious neighborhood featuring high ceilings, marble floors, and premium finishes. The property includes a swimming pool, gazebo, and beautifully landscaped gardens. Ideal for entertaining.',
    'Well-maintained home with traditional charm and modern conveniences. Features include a fireplace, study room, and large bedrooms. The compound is fully fenced with electric gates and mature trees.',
  ],
  LAND: [
    'Strategically located plot with excellent potential for residential or commercial development. The land has a gentle slope, good drainage, and access to utilities including water and electricity.',
    'Prime land offering great investment opportunity in a rapidly developing area. The plot has good road access, is near schools and shopping centers, and has clear title deeds.',
    'Flat terrain suitable for immediate development. Water and electricity connections are available. The area is experiencing rapid growth with new developments and infrastructure improvements.',
  ],
  OFFICE: [
    'Professional office space in a modern building with excellent facilities. Features include air conditioning, high-speed internet, and 24/7 security. Convenient parking and close to public transport.',
    'Prime office location with great visibility and foot traffic. The space is fitted with modern fixtures, has excellent natural light, and includes dedicated parking spaces.',
    'Flexible office space that can be customized to meet your business needs. Located in a business district with easy access to banks, restaurants, and other amenities.',
  ],
  RETAIL: [
    'Excellent retail location with high visibility and constant foot traffic. The space is ideal for a boutique, cafe, or service-based business. Includes storage area and staff facilities.',
  ],
  STUDENT: [
    'Secure and convenient student accommodation with all necessary amenities. Located within walking distance to the main campus, library, and other student facilities.',
  ],
  COMMERCIAL: [
    'Versatile commercial property suitable for a variety of uses, including warehousing, light manufacturing, or distribution. Features high ceilings, loading docks, and ample parking.',
  ],
}

function getRandomElement<T>(array: T[]): T {
  return array[Math.floor(Math.random() * array.length)]
}

function getRandomElements<T>(array: T[], count: number): T[] {
  const shuffled = [...array].sort(() => 0.5 - Math.random())
  return shuffled.slice(0, count)
}

function generatePrice(type: PropertyType, status: PropertyStatus): number {
  let basePrice: number
  
  if (status === 'FOR_RENT') {
    switch (type) {
      case 'APARTMENT':
        basePrice = Math.floor(Math.random() * 100000) + 20000 // 20k - 120k
        break
      case 'HOUSE':
        basePrice = Math.floor(Math.random() * 200000) + 50000 // 50k - 250k
        break
      case 'OFFICE':
        basePrice = Math.floor(Math.random() * 150000) + 30000 // 30k - 180k
        break
      default:
        basePrice = Math.floor(Math.random() * 50000) + 10000 // 10k - 60k
    }
  } else { // FOR_SALE
    switch (type) {
      case 'APARTMENT':
        basePrice = Math.floor(Math.random() * 8000000) + 2000000 // 2M - 10M
        break
      case 'HOUSE':
        basePrice = Math.floor(Math.random() * 15000000) + 5000000 // 5M - 20M
        break
      case 'LAND':
        basePrice = Math.floor(Math.random() * 10000000) + 1000000 // 1M - 11M
        break
      case 'OFFICE':
        basePrice = Math.floor(Math.random() * 20000000) + 3000000 // 3M - 23M
        break
      default:
        basePrice = Math.floor(Math.random() * 5000000) + 1000000 // 1M - 6M
    }
  }
  
  return basePrice * 100 // Convert to cents
}

function generatePropertyData(type: PropertyType) {
  const status = getRandomElement(['FOR_RENT', 'FOR_SALE'] as PropertyStatus[])
  const location = getRandomElement(locations)
  const title = getRandomElement(propertyTitles[type])
  const description = getRandomElement(propertyDescriptions[type])
  const price = generatePrice(type, status)
  
  let bedrooms: number | null = null
  let bathrooms: number | null = null
  let sizeSqm: number | null = null
  
  if (type === 'APARTMENT' || type === 'HOUSE') {
    bedrooms = Math.floor(Math.random() * 5) + 1 // 1-5 bedrooms
    bathrooms = Math.floor(Math.random() * 3) + 1 // 1-3 bathrooms
    sizeSqm = type === 'APARTMENT' 
      ? Math.floor(Math.random() * 150) + 50  // 50-200 sqm
      : Math.floor(Math.random() * 300) + 150 // 150-450 sqm
  } else if (type === 'LAND') {
    sizeSqm = Math.floor(Math.random() * 2000) + 500 // 500-2500 sqm
  } else if (type === 'OFFICE') {
    sizeSqm = Math.floor(Math.random() * 200) + 50 // 50-250 sqm
  }
  
  const amenities = getRandomElements(amenitiesList, Math.floor(Math.random() * 6) + 3)
  const yearBuilt = Math.floor(Math.random() * 20) + 2005 // 2005-2024
  
  return {
    title: `${title} - ${location.name}`,
    description,
    type,
    status,
    price,
    bedrooms,
    bathrooms,
    sizeSqm,
    amenities,
    yearBuilt,
    location,
    coordinates: `POINT(${location.lng} ${location.lat})`,
    isVerified: Math.random() > 0.3, // 70% verified
    isFeatured: Math.random() > 0.8, // 20% featured
    viewCount: Math.floor(Math.random() * 1000),
  }
}

async function main() {
  console.log('🌱 Starting database seed...')

  // Clear existing data
  console.log('🧹 Cleaning up existing data...')
  await prisma.favorite.deleteMany()
  await prisma.lead.deleteMany()
  await prisma.boost.deleteMany()
  await prisma.media.deleteMany()
  await prisma.property.deleteMany()
  await prisma.subscription.deleteMany()
  await prisma.payment.deleteMany()
  await prisma.agent.deleteMany()
  await prisma.agency.deleteMany()
  await prisma.plan.deleteMany()
  await prisma.location.deleteMany()
  await prisma.user.deleteMany()

  // Create subscription plans
  console.log('📋 Creating subscription plans...')
  const plans = await Promise.all([
    prisma.plan.create({
      data: {
        name: 'Basic',
        slug: 'basic',
        description: 'Perfect for individual agents starting out',
        priceKes: 150000, // KES 1,500
        priceUsd: 1000,   // USD 10
        listingLimit: 5,
        features: [
          'Up to 5 active listings',
          'Basic property analytics',
          'Email lead notifications',
          'Standard customer support',
          'Mobile app access'
        ],
        interval: 'MONTH',
        isActive: true,
        sortOrder: 1,
      },
    }),
    prisma.plan.create({
      data: {
        name: 'Pro',
        slug: 'pro',
        description: 'Ideal for growing agencies and active agents',
        priceKes: 500000, // KES 5,000
        priceUsd: 3500,   // USD 35
        listingLimit: 20,
        features: [
          'Up to 20 active listings',
          'Featured placement in search',
          'Advanced analytics & insights',
          'WhatsApp lead notifications',
          'Priority customer support',
          'Lead management tools',
          'Social media integration'
        ],
        interval: 'MONTH',
        isActive: true,
        sortOrder: 2,
      },
    }),
    prisma.plan.create({
      data: {
        name: 'Premium',
        slug: 'premium',
        description: 'For established agencies and top performers',
        priceKes: 1200000, // KES 12,000
        priceUsd: 8000,    // USD 80
        listingLimit: null, // Unlimited
        features: [
          'Unlimited active listings',
          'Homepage carousel placement',
          'Advanced analytics & reports',
          'WhatsApp & SMS notifications',
          'Dedicated account manager',
          'API access for integrations',
          'Custom branding options',
          'Team collaboration tools',
          'Market insights & trends'
        ],
        interval: 'MONTH',
        isActive: true,
        sortOrder: 3,
      },
    }),
  ])

  // Create locations
  console.log('📍 Creating locations...')
  const createdLocations = await Promise.all(
    locations.map(loc =>
      prisma.location.create({
        data: {
          country: 'Kenya',
          admin1: loc.admin1,
          city: loc.city,
          neighborhood: loc.name,
          latitude: loc.lat,
          longitude: loc.lng,
        },
      })
    )
  )

  // Create admin user
  console.log('👤 Creating admin user...')
  const adminUser = await prisma.user.create({
    data: {
      name: 'Admin User',
      email: 'admin@re-kenya.com',
      role: 'ADMIN',
      emailVerified: new Date(),
    },
  })

  // Create sample vendors
  console.log('🏢 Creating sample vendors and agencies...')
  const vendors = []
  const agencies = []

  // Create agencies first
  const agencyNames = [
    'Nairobi Premier Realty', 'Kenya Property Solutions', 'Urban Homes Ltd',
    'Prestige Real Estate', 'Capital City Properties', 'Elite Property Group'
  ]

  for (let i = 0; i < agencyNames.length; i++) {
    const ownerEmail = `agency${i + 1}@re-kenya.com`
    const owner = await prisma.user.create({
      data: {
        name: `Agency Owner ${i + 1}`,
        email: ownerEmail,
        role: 'VENDOR',
        emailVerified: new Date(),
        phone: `+254 70${String(i + 1).padStart(7, '0')}`,
      },
    })

    const agency = await prisma.agency.create({
      data: {
        name: agencyNames[i],
        slug: slugify(agencyNames[i], { lower: true }),
        ownerId: owner.id,
        bio: `${agencyNames[i]} is a leading real estate agency in Kenya, specializing in residential and commercial properties across Nairobi and its environs.`,
        phone: `+254 70${String(i + 1).padStart(7, '0')}`,
        email: ownerEmail,
        website: `https://${slugify(agencyNames[i], { lower: true })}.co.ke`,
        verified: true,
        locationId: getRandomElement(createdLocations).id,
      },
    })

    agencies.push(agency)
    vendors.push(owner)

    // Create agent profile
    await prisma.agent.create({
      data: {
        userId: owner.id,
        agencyId: agency.id,
        verified: true,
        kycStatus: 'APPROVED',
        licenseNumber: `LIC${String(i + 1).padStart(4, '0')}`,
        specialties: getRandomElements(['residential', 'commercial', 'land', 'luxury'], 2),
        yearsExperience: Math.floor(Math.random() * 10) + 2,
        languages: ['English', 'Swahili'],
      },
    })

    // Create active subscription for each agency
    const plan = getRandomElement(plans)
    await prisma.subscription.create({
      data: {
        vendorId: owner.id,
        planId: plan.id,
        status: 'ACTIVE',
        startAt: new Date(),
        endAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
        renewalAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        provider: 'STRIPE',
        providerSubId: `sub_${Math.random().toString(36).substr(2, 9)}`,
        entitlementSnapshot: plan.features,
      },
    })
  }

  // Create individual agents
  const agentNames = [
    'John Kamau', 'Mary Wanjiku', 'Peter Ochieng', 'Grace Akinyi',
    'David Mwangi', 'Sarah Njeri', 'James Kiprotich', 'Lucy Wambui'
  ]

  for (let i = 0; i < agentNames.length; i++) {
    const email = `agent${i + 1}@re-kenya.com`
    const vendor = await prisma.user.create({
      data: {
        name: agentNames[i],
        email,
        role: 'VENDOR',
        emailVerified: new Date(),
        phone: `+254 71${String(i + 1).padStart(7, '0')}`,
        bio: `Experienced real estate agent specializing in residential properties in Nairobi.`,
      },
    })

    vendors.push(vendor)

    // Some agents work for agencies
    const agency = Math.random() > 0.5 ? getRandomElement(agencies) : null

    await prisma.agent.create({
      data: {
        userId: vendor.id,
        agencyId: agency?.id,
        verified: Math.random() > 0.3,
        kycStatus: getRandomElement(['PENDING', 'APPROVED', 'UNDER_REVIEW']),
        specialties: getRandomElements(['residential', 'commercial', 'land'], 1),
        yearsExperience: Math.floor(Math.random() * 8) + 1,
        languages: ['English', 'Swahili'],
      },
    })

    // Create subscription for independent agents
    if (Math.random() > 0.2) { // 80% have subscriptions
      const plan = getRandomElement(plans)
      await prisma.subscription.create({
        data: {
          vendorId: vendor.id,
          planId: plan.id,
          status: getRandomElement(['ACTIVE', 'ACTIVE', 'ACTIVE', 'PAST_DUE']), // Mostly active
          startAt: new Date(Date.now() - Math.random() * 60 * 24 * 60 * 60 * 1000), // Random start within last 60 days
          endAt: new Date(Date.now() + Math.random() * 30 * 24 * 60 * 60 * 1000), // Random end within next 30 days
          renewalAt: new Date(Date.now() + Math.random() * 30 * 24 * 60 * 60 * 1000),
          provider: getRandomElement(['STRIPE', 'MPESA']),
          providerSubId: `sub_${Math.random().toString(36).substr(2, 9)}`,
          entitlementSnapshot: plan.features,
        },
      })
    }
  }

  // Create sample visitors
  console.log('👥 Creating sample visitors...')
  const visitorNames = [
    'Alice Muthoni', 'Robert Kipchoge', 'Faith Atieno', 'Michael Barasa'
  ]

  for (let i = 0; i < visitorNames.length; i++) {
    await prisma.user.create({
      data: {
        name: visitorNames[i],
        email: `visitor${i + 1}@example.com`,
        role: 'VISITOR',
        emailVerified: new Date(),
      },
    })
  }

  // Create properties
  console.log('🏠 Creating sample properties...')
  const propertyTypes: PropertyType[] = ['APARTMENT', 'HOUSE', 'LAND', 'OFFICE']
  const properties = []

  for (let i = 0; i < 200; i++) {
    const type = getRandomElement(propertyTypes)
    const propertyData = generatePropertyData(type)
    const vendor = getRandomElement(vendors)
    const location = createdLocations.find(l => l.neighborhood === propertyData.location.name)!
    
    // Create slug
    const baseSlug = slugify(`${propertyData.title}`, { lower: true, strict: true }).slice(0, 180)
    let slug = baseSlug
    let suffix = 1
    
    // Ensure unique slug
    while (await prisma.property.findUnique({ where: { slug } })) {
      slug = `${baseSlug}-${suffix++}`
    }

    const property = await prisma.property.create({
      data: {
        title: propertyData.title,
        slug,
        description: propertyData.description as string,
        type: propertyData.type,
        status: propertyData.status,
        price: propertyData.price,
        currency: 'KES',
        bedrooms: propertyData.bedrooms,
        bathrooms: propertyData.bathrooms,
        sizeSqm: propertyData.sizeSqm,
        amenities: propertyData.amenities,
        yearBuilt: propertyData.yearBuilt,
        locationId: location.id,
        vendorId: vendor.id,
        agencyId: (vendor as any).ownedAgency?.id,
        coordinates: propertyData.coordinates,
        isVerified: propertyData.isVerified,
        isFeatured: propertyData.isFeatured,
        viewCount: propertyData.viewCount,
        isActive: true,
        publishedAt: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000), // Random date within last 30 days
        metaTitle: `${propertyData.title} | Kenya Real Estate Directory`,
        metaDescription: (propertyData.description as string).slice(0, 160),
      },
    })

    properties.push(property)

    // Add sample media (placeholder images)
    const imageCount = Math.floor(Math.random() * 5) + 1 // 1-5 images
    for (let j = 0; j < imageCount; j++) {
      await prisma.media.create({
        data: {
          propertyId: property.id,
          kind: 'IMAGE',
          url: `https://picsum.photos/seed/${property.id}/800/600`,
          alt: `${property.title} - Image ${j + 1}`,
          sortOrder: j,
        },
      })
    }

    // Create some boosts for featured properties
    if (propertyData.isFeatured && Math.random() > 0.5) {
      await prisma.boost.create({
        data: {
          propertyId: property.id,
          startAt: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000),
          endAt: new Date(Date.now() + Math.random() * 7 * 24 * 60 * 60 * 1000),
          amount: 50000, // KES 500
          currency: 'KES',
          isActive: true,
        },
      })
    }
  }

  // Create sample leads
  console.log('📧 Creating sample leads...')
  const leadNames = [
    'John Doe', 'Jane Smith', 'Michael Johnson', 'Sarah Wilson',
    'David Brown', 'Lisa Davis', 'Robert Miller', 'Emily Garcia'
  ]

  for (let i = 0; i < 50; i++) {
    const property = getRandomElement(properties)
    const leadName = getRandomElement(leadNames)
    const email = `${leadName.toLowerCase().replace(' ', '.')}${i}@example.com`
    
    await prisma.lead.create({
      data: {
        propertyId: property.id,
        name: leadName,
        email,
        phone: Math.random() > 0.5 ? `+254 7${String(Math.floor(Math.random() * 100000000)).padStart(8, '0')}` : null,
        message: `Hi, I'm interested in this property. Can you provide more details and arrange a viewing?`,
        source: getRandomElement(['website', 'whatsapp', 'phone']),
        status: getRandomElement(['NEW', 'CONTACTED', 'QUALIFIED', 'CLOSED']),
        assignedToId: property.vendorId,
        createdAt: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000),
      },
    })
  }

  // Create sample payments
  console.log('💳 Creating sample payments...')
  for (const vendor of vendors.slice(0, 10)) { // First 10 vendors
    const plan = getRandomElement(plans)
    await prisma.payment.create({
      data: {
        vendorId: vendor.id,
        amount: plan.priceKes,
        currency: 'KES',
        provider: getRandomElement(['STRIPE', 'MPESA']),
        providerRef: `pay_${Math.random().toString(36).substr(2, 12)}`,
        status: 'COMPLETED',
        purpose: 'SUBSCRIPTION',
        metadata: { planId: plan.id },
        createdAt: new Date(Date.now() - Math.random() * 60 * 24 * 60 * 60 * 1000),
      },
    })
  }

  console.log('✅ Database seeded successfully!')
  console.log(`📊 Created:`)
  console.log(`   • ${plans.length} subscription plans`)
  console.log(`   • ${createdLocations.length} locations`)
  console.log(`   • ${vendors.length + 1 + visitorNames.length} users (${vendors.length} vendors, 1 admin, ${visitorNames.length} visitors)`)
  console.log(`   • ${agencies.length} agencies`)
  console.log(`   • ${properties.length} properties`)
  console.log(`   • ~${properties.length * 3} media files`)
  console.log(`   • 50 sample leads`)
  console.log(`   • 10 sample payments`)
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:')
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })