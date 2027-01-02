import { createFileRoute } from '@tanstack/react-router'
import { AuthPage } from '@/components/auth/auth-page'

export const Route = createFileRoute('/sign-up')({
  component: () => <AuthPage key="sign-up" mode="sign-up" />,
})
