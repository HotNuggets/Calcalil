import { Outlet } from 'react-router-dom'
import AccessibilityWidget from './AccessibilityWidget/AccessibilityWidget'

// Wraps every route so app-wide UI (like the accessibility button) appears on all pages.
const RootLayout = () => (
  <>
    <Outlet />
    <AccessibilityWidget />
  </>
)

export default RootLayout
