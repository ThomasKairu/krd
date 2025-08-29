import type { NextAuthOptions } from 'next-auth'
import { PrismaAdapter } from '@auth/prisma-adapter'
import GoogleProvider from 'next-auth/providers/google'
import EmailProvider from 'next-auth/providers/email'
import { db } from '@/lib/db'
import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(db),
  session: {
    strategy: 'jwt',
  },
  pages: {
    signIn: '/auth/login',
    signUp: '/auth/register',
    error: '/auth/error',
    verifyRequest: '/auth/verify-request',
  },
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      profile(profile) {
        return {
          id: profile.sub,
          name: profile.name,
          email: profile.email,
          image: profile.picture,
          role: 'VISITOR', // Default role
        }
      },
    }),
    EmailProvider({
      from: process.env.EMAIL_FROM || 'noreply@re-kenya.com',
      sendVerificationRequest: async ({ identifier: email, url }) => {
        try {
          await resend.emails.send({
            from: 'Kenya Real Estate <noreply@re-kenya.com>',
            to: email,
            subject: 'Sign in to Kenya Real Estate Directory',
            html: `
              <!DOCTYPE html>
              <html>
                <head>
                  <meta charset="utf-8">
                  <title>Sign in to Kenya Real Estate</title>
                </head>
                <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
                  <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; border-radius: 10px; text-align: center; margin-bottom: 30px;">
                    <h1 style="color: white; margin: 0; font-size: 28px;">Kenya Real Estate Directory</h1>
                    <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0 0;">Your trusted property platform</p>
                  </div>
                  
                  <div style="background: #f8f9fa; padding: 30px; border-radius: 10px; text-align: center;">
                    <h2 style="color: #2d3748; margin: 0 0 20px 0;">Sign in to your account</h2>
                    <p style="color: #4a5568; margin-bottom: 30px;">Click the button below to sign in to your account. This link will expire in 24 hours.</p>
                    
                    <a href="${url}" style="display: inline-block; background: #667eea; color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; font-weight: bold; font-size: 16px; margin: 20px 0;">
                      Sign In
                    </a>
                    
                    <p style="color: #718096; font-size: 14px; margin-top: 30px;">
                      If you didn't request this email, you can safely ignore it.
                    </p>
                  </div>
                  
                  <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #e2e8f0;">
                    <p style="color: #a0aec0; font-size: 12px;">
                      © 2024 Kenya Real Estate Directory. All rights reserved.
                    </p>
                  </div>
                </body>
              </html>
            `,
          })
        } catch (error) {
          console.error('Failed to send verification email:', error)
          throw new Error('Failed to send verification email')
        }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, account, profile }) {
      if (user) {
        token.role = user.role
        token.id = user.id
      }
      return token
    },
    async session({ session, token }) {
      if (token && session.user) {
        session.user.id = token.id as string
        session.user.role = token.role as string
      }
      return session
    },
    async signIn({ user, account, profile }) {
      if (account?.provider === 'google') {
        try {
          // Check if user exists
          const existingUser = await db.user.findUnique({
            where: { email: user.email! },
          })

          if (!existingUser) {
            // Create new user with default VISITOR role
            await db.user.create({
              data: {
                email: user.email!,
                name: user.name,
                avatar: user.image,
                role: 'VISITOR',
                emailVerified: new Date(),
              },
            })
          }
        } catch (error) {
          console.error('Error in signIn callback:', error)
          return false
        }
      }
      return true
    },
  },
  events: {
    async createUser({ user }) {
      // Send welcome email
      if (user.email) {
        try {
          await resend.emails.send({
            from: 'Kenya Real Estate <welcome@re-kenya.com>',
            to: user.email,
            subject: 'Welcome to Kenya Real Estate Directory! 🏡',
            html: `
              <!DOCTYPE html>
              <html>
                <head>
                  <meta charset="utf-8">
                  <title>Welcome to Kenya Real Estate</title>
                </head>
                <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
                  <div style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); padding: 30px; border-radius: 10px; text-align: center; margin-bottom: 30px;">
                    <h1 style="color: white; margin: 0; font-size: 28px;">🏡 Welcome to Kenya Real Estate!</h1>
                    <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0 0;">Your journey to finding the perfect property starts here</p>
                  </div>
                  
                  <div style="background: #f8f9fa; padding: 30px; border-radius: 10px;">
                    <h2 style="color: #2d3748; margin: 0 0 20px 0;">Hello ${user.name || 'there'}! 👋</h2>
                    
                    <p style="color: #4a5568; margin-bottom: 20px;">
                      Thank you for joining Kenya's premier real estate platform. Here's what you can do:
                    </p>
                    
                    <div style="margin: 25px 0;">
                      <h3 style="color: #2d3748; margin-bottom: 15px;">🔍 For Property Seekers:</h3>
                      <ul style="color: #4a5568; margin-left: 20px;">
                        <li>Browse thousands of verified properties across Kenya</li>
                        <li>Use our advanced search filters and map view</li>
                        <li>Save your favorite properties</li>
                        <li>Contact agents directly via WhatsApp</li>
                        <li>Set up property alerts for your criteria</li>
                      </ul>
                    </div>
                    
                    <div style="margin: 25px 0;">
                      <h3 style="color: #2d3748; margin-bottom: 15px;">🏢 For Property Owners & Agents:</h3>
                      <ul style="color: #4a5568; margin-left: 20px;">
                        <li>List your properties with professional photos</li>
                        <li>Reach thousands of potential buyers/tenants</li>
                        <li>Manage leads and inquiries in one place</li>
                        <li>Boost your listings for maximum visibility</li>
                        <li>Get detailed analytics and insights</li>
                      </ul>
                    </div>
                    
                    <div style="text-align: center; margin: 30px 0;">
                      <a href="${process.env.NEXTAUTH_URL}" style="display: inline-block; background: #10b981; color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; font-weight: bold; font-size: 16px;">
                        Start Exploring Properties
                      </a>
                    </div>
                    
                    <p style="color: #718096; font-size: 14px; margin-top: 30px;">
                      Need help getting started? Reply to this email or contact our support team.
                    </p>
                  </div>
                  
                  <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #e2e8f0;">
                    <p style="color: #a0aec0; font-size: 12px;">
                      © 2024 Kenya Real Estate Directory. All rights reserved.<br>
                      Connecting Kenyans to their dream properties since 2024.
                    </p>
                  </div>
                </body>
              </html>
            `,
          })
        } catch (error) {
          console.error('Failed to send welcome email:', error)
        }
      }
    },
  },
}