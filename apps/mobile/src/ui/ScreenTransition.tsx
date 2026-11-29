import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { AccessibilityInfo, Animated, Easing } from 'react-native'

/** How long a screen takes to come in, and how far it comes: little of both, so that it is felt and not waited for. */
const DURATION_MS = 180
const RISE = 10

/**
 * A screen that comes in softly when `id` changes: it fades in and rises a few points. It does nothing when the id is the same, which is when the screen is only
 * brought up to date, and nothing at all when the system has been told to reduce motion.
 */
export function ScreenTransition(props: { id: string; children: ReactNode }) {
  const progress = useRef(new Animated.Value(1)).current
  const shown = useRef(props.id)
  const [still, setStill] = useState(false)

  useEffect(() => {
    let current = true
    AccessibilityInfo.isReduceMotionEnabled().then(
      (on) => current && setStill(on),
      () => undefined
    )
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setStill)
    return () => {
      current = false
      subscription.remove()
    }
  }, [])

  // Before the new screen is painted, so that it does not show whole for a frame and then go away to come in.
  useLayoutEffect(() => {
    if (shown.current === props.id) return
    shown.current = props.id
    if (still) return
    progress.setValue(0)
    Animated.timing(progress, { toValue: 1, duration: DURATION_MS, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start()
  }, [props.id, progress, still])

  return (
    <Animated.View style={{ flex: 1, opacity: progress, transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [RISE, 0] }) }] }}>
      {props.children}
    </Animated.View>
  )
}
