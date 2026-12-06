import { Motion } from 'app-device'
import { useEffect } from 'react'

import { makeMutable } from '../motion'

const clampUnit = (value: number): number => (Number.isNaN(value) ? 0 : Math.max(-1, Math.min(1, value)))

/** How the device is held, each axis in -1..1. Flat while no card asks for tilt. */
export const cardTilt = { x: makeMutable(0), y: makeMutable(0) }

let users = 0
let stop: (() => void) | null = null

function setTilt(x: number, y: number) {
  cardTilt.x.set(x)
  cardTilt.y.set(y)
}

function start() {
  if (!Motion.isDeviceMotionAvailable || stop) {
    return
  }
  // Same arithmetic as the expo-sensors DeviceMotion listener of the React Native build.
  stop = Motion.setDeviceMotionListener(50, (beta, gamma) => {
    setTilt(clampUnit(gamma / 30), clampUnit((beta - 60) / 30))
  })
}

/** Keeps `cardTilt` live while `active`. Every card shares one sensor listener, and none of them re-renders for it. */
export function useCardTilt(active: boolean): void {
  useEffect(() => {
    if (!active) {
      return
    }

    users += 1
    if (users === 1) {
      start()
    }

    return () => {
      users -= 1
      if (users === 0) {
        stop?.()
        stop = null
        setTilt(0, 0)
      }
    }
  }, [active])
}
