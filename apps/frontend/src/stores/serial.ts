/**
 * Serialisiert asynchrone Store-Actions, die denselben Zustand lesen-und-zurückschreiben (z. B.
 * `strengthOrder`): ohne das würden zwei schnell hintereinander ausgelöste Klicks (z. B. beim
 * Aufbau der Anwesenheitsliste) beide noch den alten Stand lesen und sich gegenseitig
 * überschreiben, statt sich zu addieren.
 */
export function createSerialRunner() {
  let queue: Promise<unknown> = Promise.resolve()
  return function serial<T>(fn: () => Promise<T>): Promise<T> {
    const result = queue.then(fn, fn)
    queue = result.then(
      () => undefined,
      () => undefined,
    )
    return result
  }
}
