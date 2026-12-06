import { describe, expect, test } from 'bun:test'
import { Easing, withDecay, withSpring, withTiming, type AnimationObject } from './animations'

const start = (animation: number, from: number) => {
  const object = animation as unknown as AnimationObject
  object.start(from, 0, null)
  return object
}

describe('withTiming', () => {
  test('follows its easing and lands exactly on the target', () => {
    const timing = start(withTiming(10, { duration: 100, easing: Easing.linear }), 0)
    expect(timing.step(50)).toBe(false)
    expect(timing.current).toBe(5)
    expect(timing.step(100)).toBe(true)
    expect(timing.current).toBe(10)
  })
})

describe('withSpring', () => {
  test('settles on the target without visible overshoot', () => {
    const spring = start(withSpring(1, { damping: 20, stiffness: 120, mass: 1 }), 0)
    let peak = 0
    let finished = false
    for (let now = 16; now <= 2000 && !finished; now += 16) {
      finished = spring.step(now)
      peak = Math.max(peak, spring.current)
    }
    expect(finished).toBe(true)
    expect(spring.current).toBe(1)
    expect(peak).toBeLessThanOrEqual(1.05)
  })
})

describe('withDecay', () => {
  test('stops at the clamp it runs into', () => {
    const decay = start(withDecay({ velocity: 1000, clamp: [0, 50] }), 0)
    let finished = false
    for (let now = 16; now <= 5000 && !finished; now += 16) finished = decay.step(now)
    expect(finished).toBe(true)
    expect(decay.current).toBe(50)
  })
})
