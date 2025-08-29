import { Resend } from 'resend'
import { db } from '@/lib/db'

const resend = new Resend(process.env.RESEND_API_KEY)

interface EmailOptions {
  to: string | string[]
  subject: string
  html: string
  from?: string
}

interface SMSOptions {
  to: string
  message: string
}

interface WhatsAppOptions {
  to: string
  message: string
  template?: string
  variables?: Record<string, string>
}

export class NotificationService {
  async sendEmail(options: EmailOptions): Promise<boolean> {
    try {
      await resend.emails.send({
        from: options.from || 'Kenya Real Estate <noreply@re-kenya.com>',
        to: Array.isArray(options.to) ? options.to : [options.to],
        subject: options.subject,
        html: options.html,
      })
      return true
    } catch (error) {
      console.error('Email send error:', error)
      return false
    }
  }

  async sendSMS(options: SMSOptions): Promise<boolean> {
    try {
      // Using Africa's Talking SMS API
      const response = await fetch('https://api.africastalking.com/version1/messaging', {
        method: 'POST',
        headers: {
          'apiKey': process.env.AFRICAS_TALKING_API_KEY!,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          username: process.env.AFRICAS_TALKING_USERNAME!,
          to: options.to,
          message: options.message,
        }),
      })

      const result = await response.json()
      return result.SMSMessageData?.Recipients?.[0]?.status === 'Success'
    } catch (error) {
      console.error('SMS send error:', error)
      return false
    }
  }

  async sendWhatsApp(options: WhatsAppOptions): Promise<boolean> {
    try {
      // Using Meta WhatsApp Cloud API
      const accessToken = process.env.WHATSAPP_ACCESS_TOKEN!
      const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID!

      let messageData: any = {
        messaging_product: 'whatsapp',
        to: options.to.replace(/^\+/, ''),
        type: 'text',
        text: {
          body: options.message,
        },
      }

      if (options.template) {
        messageData = {
          messaging_product: 'whatsapp',
          to: options.to.replace(/^\+/, ''),
          type: 'template',
          template: {
            name: options.template,
            language: {
              code: 'en',
            },
            components: options.variables ? [
              {
                type: 'body',
                parameters: Object.values(options.variables).map(value => ({
                  type: 'text',
                  text: value,
                })),
              },
            ] : [],
          },
        }
      }

      const response = await fetch(
        `https://graph.facebook.com/v18.0/${phoneNumberId}/messages`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(messageData),
        }
      )

      const result = await response.json()
      return response.ok && result.messages?.[0]?.id
    } catch (error) {
      console.error('WhatsApp send error:', error)
      return false
    }
  }

  async notifyNewLead({
    leadId,
    propertyTitle,
    leadName,
    leadEmail,
    leadPhone,
    leadMessage,
    vendorId,
  }: {
    leadId: string
    propertyTitle: string
    leadName: string
    leadEmail: string
    leadPhone?: string
    leadMessage: string
    vendorId: string
  }) {
    try {
      const vendor = await db.user.findUnique({
        where: { id: vendorId },
        select: { email: true, phone: true, name: true },
      })

      if (!vendor) return

      // Send email notification
      if (vendor.email) {
        const emailSent = await this.sendEmail({
          to: vendor.email,
          subject: `New Lead for "${propertyTitle}"`,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
              <div style="background: #10b981; padding: 20px; text-align: center; border-radius: 10px 10px 0 0;">
                <h1 style="color: white; margin: 0;">🎉 New Lead!</h1>
              </div>
              
              <div style="background: #f8f9fa; padding: 30px; border-radius: 0 0 10px 10px;">
                <h2 style="color: #2d3748; margin: 0 0 20px 0;">Property: ${propertyTitle}</h2>
                
                <div style="background: white; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
                  <h3 style="color: #2d3748; margin: 0 0 15px 0;">Lead Details</h3>
                  <p><strong>Name:</strong> ${leadName}</p>
                  <p><strong>Email:</strong> ${leadEmail}</p>
                  ${leadPhone ? `<p><strong>Phone:</strong> ${leadPhone}</p>` : ''}
                  <p><strong>Message:</strong></p>
                  <p style="background: #f1f5f9; padding: 15px; border-radius: 6px; margin: 0;">${leadMessage}</p>
                </div>
                
                <div style="text-align: center; margin-top: 30px;">
                  <a href="${process.env.NEXTAUTH_URL}/vendor/leads" style="display: inline-block; background: #10b981; color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; font-weight: bold;">
                    View in Dashboard
                  </a>
                </div>
                
                ${leadPhone ? `
                  <div style="text-align: center; margin-top: 15px;">
                    <a href="https://wa.me/${leadPhone.replace(/^\+/, '')}?text=Hi ${leadName}, I saw your inquiry about ${propertyTitle}. I'd be happy to help!" style="display: inline-block; background: #25d366; color: white; padding: 12px 25px; text-decoration: none; border-radius: 8px; font-weight: bold;">
                      💬 Reply via WhatsApp
                    </a>
                  </div>
                ` : ''}
              </div>
            </div>
          `,
        })

        console.log('Lead email notification sent:', emailSent)
      }

      // Send WhatsApp notification
      if (vendor.phone) {
        const whatsappMessage = `🏠 New lead for "${propertyTitle}"!\n\nFrom: ${leadName} (${leadEmail})\n${leadPhone ? `Phone: ${leadPhone}\n` : ''}Message: ${leadMessage}\n\nReply: ${process.env.NEXTAUTH_URL}/vendor/leads`
        
        const whatsappSent = await this.sendWhatsApp({
          to: vendor.phone,
          message: whatsappMessage,
        })

        console.log('Lead WhatsApp notification sent:', whatsappSent)
      }

      // Create in-app notification
      await db.notification.create({
        data: {
          userId: vendorId,
          title: 'New Lead Received',
          message: `${leadName} is interested in "${propertyTitle}"`,
          type: 'lead',
          channel: 'app',
          metadata: {
            leadId,
            propertyTitle,
            leadName,
            leadEmail,
            leadPhone,
          },
        },
      })

    } catch (error) {
      console.error('Error sending lead notifications:', error)
    }
  }

  async notifySubscriptionExpiring({
    userId,
    planName,
    expiryDate,
    daysLeft,
  }: {
    userId: string
    planName: string
    expiryDate: Date
    daysLeft: number
  }) {
    try {
      const user = await db.user.findUnique({
        where: { id: userId },
        select: { email: true, phone: true, name: true },
      })

      if (!user) return

      const urgencyLevel = daysLeft <= 3 ? 'urgent' : daysLeft <= 7 ? 'warning' : 'info'
      const urgencyColor = urgencyLevel === 'urgent' ? '#dc2626' : urgencyLevel === 'warning' ? '#ea580c' : '#2563eb'
      const urgencyEmoji = urgencyLevel === 'urgent' ? '🚨' : urgencyLevel === 'warning' ? '⚠️' : 'ℹ️'

      if (user.email) {
        await this.sendEmail({
          to: user.email,
          subject: `${urgencyEmoji} Your ${planName} subscription expires in ${daysLeft} days`,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
              <div style="background: ${urgencyColor}; padding: 20px; text-align: center; border-radius: 10px 10px 0 0;">
                <h1 style="color: white; margin: 0;">${urgencyEmoji} Subscription Expiring</h1>
              </div>
              
              <div style="background: #f8f9fa; padding: 30px; border-radius: 0 0 10px 10px;">
                <h2 style="color: #2d3748;">Hi ${user.name || 'there'}!</h2>
                
                <p>Your <strong>${planName}</strong> subscription will expire in <strong>${daysLeft} days</strong> on ${expiryDate.toLocaleDateString()}.</p>
                
                ${daysLeft <= 3 ? `
                  <div style="background: #fef2f2; border: 1px solid #fecaca; padding: 15px; border-radius: 8px; margin: 20px 0;">
                    <p style="color: #dc2626; margin: 0;"><strong>⚠️ Urgent Action Required</strong></p>
                    <p style="color: #7f1d1d; margin: 10px 0 0 0;">Your listings will be deactivated if your subscription expires. Renew now to maintain visibility.</p>
                  </div>
                ` : ''}
                
                <div style="text-align: center; margin: 30px 0;">
                  <a href="${process.env.NEXTAUTH_URL}/vendor/billing" style="display: inline-block; background: #10b981; color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; font-weight: bold; font-size: 16px;">
                    Renew Subscription
                  </a>
                </div>
                
                <p style="color: #6b7280; font-size: 14px;">
                  Questions? Reply to this email or contact our support team.
                </p>
              </div>
            </div>
          `,
        })
      }

      if (user.phone && daysLeft <= 7) {
        await this.sendWhatsApp({
          to: user.phone,
          message: `${urgencyEmoji} Hi ${user.name || 'there'}! Your ${planName} subscription expires in ${daysLeft} days. Renew now to keep your listings active: ${process.env.NEXTAUTH_URL}/vendor/billing`,
        })
      }

      // Create in-app notification
      await db.notification.create({
        data: {
          userId,
          title: 'Subscription Expiring',
          message: `Your ${planName} subscription expires in ${daysLeft} days`,
          type: 'subscription',
          channel: 'app',
          metadata: {
            planName,
            expiryDate: expiryDate.toISOString(),
            daysLeft,
            urgencyLevel,
          },
        },
      })

    } catch (error) {
      console.error('Error sending subscription expiry notifications:', error)
    }
  }

  async notifyPaymentSuccess({
    userId,
    amount,
    currency,
    purpose,
    planName,
  }: {
    userId: string
    amount: number
    currency: string
    purpose: string
    planName?: string
  }) {
    try {
      const user = await db.user.findUnique({
        where: { id: userId },
        select: { email: true, name: true },
      })

      if (!user?.email) return

      let subject = 'Payment Confirmed'
      let title = 'Payment Successful'
      let description = ''

      switch (purpose) {
        case 'SUBSCRIPTION':
          subject = `${planName} Subscription Activated`
          title = '🎉 Subscription Activated'
          description = `Your ${planName} subscription has been activated and is ready to use.`
          break
        case 'BOOST':
          subject = 'Property Boost Activated'
          title = '🚀 Property Boost Active'
          description = 'Your property boost has been activated and your listing is now featured.'
          break
        case 'BADGE':
          subject = 'Verification Badge Purchased'
          title = '✅ Verification Badge'
          description = 'Your verification badge purchase is complete. Review may take 1-2 business days.'
          break
      }

      await this.sendEmail({
        to: user.email,
        subject,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <div style="background: #10b981; padding: 20px; text-align: center; border-radius: 10px 10px 0 0;">
              <h1 style="color: white; margin: 0;">${title}</h1>
            </div>
            
            <div style="background: #f8f9fa; padding: 30px; border-radius: 0 0 10px 10px;">
              <h2 style="color: #2d3748;">Hi ${user.name || 'there'}!</h2>
              
              <p>${description}</p>
              
              <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0;">
                <h3 style="color: #2d3748; margin: 0 0 15px 0;">Payment Details</h3>
                <p><strong>Amount:</strong> ${currency} ${(amount / 100).toLocaleString()}</p>
                <p><strong>Date:</strong> ${new Date().toLocaleDateString()}</p>
                <p><strong>Type:</strong> ${purpose.charAt(0) + purpose.slice(1).toLowerCase()}</p>
              </div>
              
              <div style="text-align: center; margin-top: 30px;">
                <a href="${process.env.NEXTAUTH_URL}/vendor/billing" style="display: inline-block; background: #10b981; color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; font-weight: bold;">
                  View Billing History
                </a>
              </div>
            </div>
          </div>
        `,
      })

      // Create in-app notification
      await db.notification.create({
        data: {
          userId,
          title: 'Payment Successful',
          message: `Your payment of ${currency} ${(amount / 100).toLocaleString()} has been processed successfully`,
          type: 'system',
          channel: 'app',
          metadata: {
            amount,
            currency,
            purpose,
            planName,
          },
        },
      })

    } catch (error) {
      console.error('Error sending payment success notifications:', error)
    }
  }
}

export const notificationService = new NotificationService()