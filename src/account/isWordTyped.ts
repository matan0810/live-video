/** Whether the word asked for before deleting was typed; a phone may add a space or a capital. */
export function isWordTyped(typed: string, word: string) {
  return typed.trim().toLocaleLowerCase() === word;
}
