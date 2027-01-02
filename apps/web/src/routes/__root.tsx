import { Outlet, createRootRoute } from '@tanstack/react-router'
import { TanStackRouterDevtools } from '@tanstack/react-router-devtools'
import { Header } from '@/components/header'
import { StagingProvider } from '@/hooks/usePicksStaging'

export const Route = createRootRoute({
  component: RootComponent,
})

function RootComponent() {
  return (
    <>
      <Header />
      <StagingProvider>
        <Outlet />
      </StagingProvider>
      <div className="max-lg:hidden">
        <TanStackRouterDevtools position="bottom-right" />
      </div>
    </>
  )
}
