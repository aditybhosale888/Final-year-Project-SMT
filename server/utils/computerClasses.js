export const COMPUTER_CLASSES = Object.freeze(['1st Year', '2nd Year', '3rd Year']);

export function isComputerClass(value) {
  return COMPUTER_CLASSES.includes(value);
}
