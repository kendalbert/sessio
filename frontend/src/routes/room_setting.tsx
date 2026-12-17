import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/room_setting')({
  component: RouteComponent,
})

function RouteComponent() {
  return <div>Hello "/room_setting"!</div>
}
