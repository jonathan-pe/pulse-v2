import { Outlet, createRootRoute } from '@tanstack/react-router'
import { TanStackRouterDevtools } from '@tanstack/react-router-devtools'
import { BetLayoutSwitch } from '@/components/picks/bet-options'
import { Header } from '@/components/header'

export const Route = createRootRoute({
  component: RootComponent,
})

function RootComponent() {
  return (
    <>
      <Header />
      <Outlet />
      {import.meta.env.DEV ? <BetLayoutSwitch /> : null}
      <div className="max-lg:hidden">
        <TanStackRouterDevtools position="bottom-right" />
      </div>
    </>
  )
}
