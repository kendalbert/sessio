import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/modifier_compte')({
  component: RouteComponent,
})

function RouteComponent() {
  return <div>Hello "/modifier_compte"!</div>
}
