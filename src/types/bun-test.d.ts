// The subset of `bun:test` the unit tests use. bun-types would also declare Node globals that clash with the
// runtime's (`require` in nitro-ui-tgfx), so the tests get only these declarations.
declare module 'bun:test' {
  interface Matchers {
    toBe(expected: unknown): void
    toEqual(expected: unknown): void
    toBeLessThanOrEqual(expected: number): void
  }
  export function describe(name: string, body: () => void): void
  export function test(name: string, body: () => void): void
  export function expect(actual: unknown): Matchers
}
