import { index, route, type RouteConfig } from '@react-router/dev/routes'
export default [
  index('Site.tsx', {id: 'landing'}),
  route('*', 'Site.tsx'),
] satisfies RouteConfig
