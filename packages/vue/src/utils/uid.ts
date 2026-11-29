let counter = 0;

/** id único e estável por instância (o `useId` do Vue só existe a partir da 3.5; o peer é 3.4). */
export function uid(prefix = 'eds-v'): string {
  counter += 1;
  return `${prefix}-${counter}`;
}
