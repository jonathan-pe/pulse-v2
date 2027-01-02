import { betterAuth } from 'better-auth/minimal'
import { drizzleAdapter } from '@better-auth/drizzle-adapter'
import { APIError, createAuthMiddleware } from 'better-auth/api'
import { emailOTP, oneTap } from 'better-auth/plugins'
import { Resend } from 'resend'
import { getDb } from '../db/index.js'
import * as schema from '../db/schema.js'

// Resend's constructor throws without RESEND_API_KEY, which would crash tests that never send email.
let _resend: Resend | null = null
function getResend() {
  if (!_resend) _resend = new Resend(process.env.RESEND_API_KEY)
  return _resend
}

const OTP_SUBJECT: Record<'sign-in' | 'email-verification' | 'forget-password' | 'change-email', string> = {
  'sign-in': 'Your Pulse sign-in code',
  'email-verification': 'Verify your Pulse email',
  'forget-password': 'Reset your Pulse password',
  'change-email': 'Confirm your new Pulse email',
}

// Browser-facing origin (playpulse.co), not api.playpulse.co — generated links must point where users are.
const baseURL = process.env.BETTER_AUTH_URL ?? 'http://localhost:5173'

export const auth = betterAuth({
  baseURL,
  database: drizzleAdapter(getDb(), {
    provider: 'pg',
    schema,
  }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
  },
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID as string,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
    },
  },
  account: {
    accountLinking: {
      enabled: true,
      // Google verifies email ownership, so it may link to an existing email/password account.
      trustedProviders: ['google'],
    },
  },
  trustedOrigins: [baseURL],
  hooks: {
    // With requireEmailVerification, better-auth fakes success for a taken email, leaving the user waiting for a code.
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path !== '/sign-up/email' || typeof ctx.body?.email !== 'string') return
      if (await ctx.context.internalAdapter.findUserByEmail(ctx.body.email.toLowerCase())) {
        throw new APIError('UNPROCESSABLE_ENTITY', { message: 'An account with this email already exists. Try signing in.' })
      }
    }),
  },
  plugins: [
    emailOTP({
      overrideDefaultEmailVerification: true,
      async sendVerificationOTP({ email, otp, type }) {
        const { error } = await getResend().emails.send({
          from: 'Pulse <auth@playpulse.co>',
          to: email,
          subject: OTP_SUBJECT[type],
          text: `Your code is ${otp}. It expires in 5 minutes.`,
        })
        if (error) throw new Error(`Resend failed to send the ${type} code: ${error.message}`)
      },
    }),
    // Requires baseURL's origin under "Authorized JavaScript origins" in Google Cloud Console.
    oneTap(),
  ],
})
