interface RateLimitResult {
  success: boolean
  limit: number
  reset: number
  remaining: number
}

class InMemoryRateLimit {
  private store = new Map<string, { count: number; resetTime: number }>()

  async limit(
    key: string, 
    config: { limit: number; window: string }
  ): Promise<RateLimitResult> {
    const windowMs = this.parseWindow(config.window)
    const now = Date.now()
    const windowStart = now - windowMs

    // Clean up expired entries
    this.cleanup(windowStart)

    const record = this.store.get(key)
    
    if (!record || record.resetTime < now) {
      // Create new record
      this.store.set(key, {
        count: 1,
        resetTime: now + windowMs,
      })
      return {
        success: true,
        limit: config.limit,
        reset: now + windowMs,
        remaining: config.limit - 1,
      }
    }

    if (record.count >= config.limit) {
      return {
        success: false,
        limit: config.limit,
        reset: record.resetTime,
        remaining: 0,
      }
    }

    record.count++
    return {
      success: true,
      limit: config.limit,
      reset: record.resetTime,
      remaining: config.limit - record.count,
    }
  }

  private parseWindow(window: string): number {
    const match = window.match(/^(\d+)([smhd])$/)
    if (!match) throw new Error('Invalid window format')
    
    const [, amount, unit] = match
    const multipliers = { s: 1000, m: 60000, h: 3600000, d: 86400000 }
    
    return parseInt(amount) * multipliers[unit as keyof typeof multipliers]
  }

  private cleanup(before: number) {
    for (const [key, record] of this.store.entries()) {
      if (record.resetTime < before) {
        this.store.delete(key)
      }
    }
  }
}

export const ratelimit = new InMemoryRateLimit()