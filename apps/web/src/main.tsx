// First: index.css declares the cascade layers (base, ui, screens) before any rule uses them.
import './styles/index.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './app/app'
import { blockInstallBanner } from './lib/install'
import { isNative, tickOnChoices } from './lib/native'
import { listenNativePush } from './lib/native-push'
import { markScrolling } from './lib/scrolling'

// The native app goes back with the iPhone's own swipe, which already animates (page.css).
if (isNative()) document.documentElement.dataset.native = ''
listenNativePush().catch(() => {})
tickOnChoices()
// The skins' moving decor holds still while the page scrolls (lib/scrolling.ts).
markScrolling()

// Links from before the addresses lost their "#" (old notices, a checkout's way back, a plugin's
// "#/subscription"): /#/history opens /history, on arrival or when such a link is followed.
const fromHash = () => {
  if (!location.hash.startsWith('#/')) return false
  history.replaceState(null, '', location.hash.slice(1) || '/')
  return true
}
fromHash()
window.addEventListener('hashchange', () => {
  if (fromHash()) window.dispatchEvent(new PopStateEvent('popstate'))
})

const root = document.getElementById('root')
if (!root) throw new Error('missing #root')
blockInstallBanner()

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
