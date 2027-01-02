import { useState, type ComponentProps, type FormEvent } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { GoogleButton } from '@/components/auth/google-button'
import { OtpStep } from '@/components/auth/otp-step'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { authClient } from '@/lib/auth-client'

const COPY = {
  'sign-in': {
    title: 'Sign in',
    description: 'Welcome back.',
    submit: 'Sign in',
    submitting: 'Signing in…',
    failed: 'Could not sign in.',
    switchPrompt: 'New here?',
    switchLabel: 'Create an account',
    switchTo: '/sign-up',
  },
  'sign-up': {
    title: 'Create an account',
    description: 'Free picks, real odds, and a score that shows exactly how sharp your reads are.',
    submit: 'Create account',
    submitting: 'Creating account…',
    failed: 'Could not create your account.',
    switchPrompt: 'Already have an account?',
    switchLabel: 'Sign in',
    switchTo: '/sign-in',
  },
} as const

function Field({ id, label, ...props }: { id: string; label: string } & ComponentProps<typeof Input>) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} required {...props} />
    </div>
  )
}

export function AuthPage({ mode }: { mode: keyof typeof COPY }) {
  const copy = COPY[mode]
  const isSignUp = mode === 'sign-up'
  const navigate = useNavigate()
  const [step, setStep] = useState<'form' | 'otp'>('form')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function signIn() {
    const { error } = await authClient.signIn.email({ email, password })
    if (!error) {
      await navigate({ to: '/' })
    } else if (error.code === 'EMAIL_NOT_VERIFIED') {
      await authClient.emailOtp.sendVerificationOtp({ email, type: 'email-verification' })
      setStep('otp')
    } else {
      setStep('form')
      setError(error.message ?? COPY['sign-in'].failed)
    }
  }

  async function signUp() {
    const { error } = await authClient.signUp.email({ name, email, password })
    if (error) setError(error.message ?? copy.failed)
    // No sendVerificationOtp() here: signUp.email() already sent one, and a second would rotate it out.
    else setStep('otp')
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setIsSubmitting(true)
    await (isSignUp ? signUp() : signIn())
    setIsSubmitting(false)
  }

  return (
    <div className="mx-auto flex w-full flex-1 flex-col items-center justify-center px-4 py-16 max-lg:py-10">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>{step === 'form' ? copy.title : 'Verify your email'}</CardTitle>
          {step === 'form' ? <CardDescription>{copy.description}</CardDescription> : null}
        </CardHeader>
        <CardContent>
          {step === 'otp' ? (
            <OtpStep email={email} onVerified={signIn} />
          ) : (
            <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
              {isSignUp ? (
                <Field id="name" label="Name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
              ) : null}
              <Field
                id="email"
                label="Email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <Field
                id="password"
                label="Password"
                type="password"
                autoComplete={isSignUp ? 'new-password' : 'current-password'}
                minLength={isSignUp ? 8 : undefined}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              {error ? <p className="text-sm text-destructive">{error}</p> : null}
              <Button type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting ? copy.submitting : copy.submit}
              </Button>
              <div className="flex items-center gap-3">
                <Separator className="flex-1" />
                <span className="text-xs text-muted-foreground">or</span>
                <Separator className="flex-1" />
              </div>
              <GoogleButton />
              <p className="text-center text-sm text-muted-foreground">
                {copy.switchPrompt}{' '}
                <Link to={copy.switchTo} className="text-foreground underline underline-offset-4">
                  {copy.switchLabel}
                </Link>
              </p>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
