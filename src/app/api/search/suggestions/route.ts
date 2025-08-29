import { NextRequest, NextResponse } from 'next/server'
import { searchService } from '@/lib/search'

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const query = searchParams.get('q') || ''
    const limit = Math.min(Number(searchParams.get('limit')) || 10, 20)

    if (!query || query.length < 2) {
      return NextResponse.json({ suggestions: [] })
    }

    const suggestions = await searchService.getSuggestions(query, limit)
    return NextResponse.json({ suggestions })

  } catch (error) {
    console.error('Suggestions API error:', error)
    return NextResponse.json(
      { error: 'Failed to get suggestions' },
      { status: 500 }
    )
  }
}