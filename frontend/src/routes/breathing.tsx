import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/breathing')({
  component: RouteComponent,
})

function RouteComponent() {
  return <div>Hello "/breathing"!</div>
}
