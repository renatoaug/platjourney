/** Decorative Nexo illustration. Working adds floating guide fragments, not measured progress. */
import { Icon } from '../ui/icon'
import { BuddyAvatar } from './buddy-avatar'
import './nexo-hero.css'

export function NexoHero({
  working = false,
  reaction = 0,
}: {
  working?: boolean
  reaction?: number
}) {
  return (
    <span
      key={reaction}
      className={`nexo-hero${working ? ' working' : ''}${reaction > 0 ? ' received' : ''}`}
      aria-hidden="true"
    >
      <BuddyAvatar className="nexo-avatar" />
      {working && (
        <span className="nexo-processing">
          <span className="nexo-orbit" />
          <span className="nexo-document nexo-document-left">
            <Icon name="trophy" />
            <span>
              <i />
              <i />
              <i />
            </span>
          </span>
          <span className="nexo-document nexo-document-right">
            <Icon name="shield" />
            <span>
              <i />
              <i />
              <i />
            </span>
          </span>
          <span className="nexo-platform" />
        </span>
      )}
      <span className="nexo-keys">
        <span>△</span>
        <span>○</span>
        <span>×</span>
        <span>□</span>
      </span>
    </span>
  )
}
