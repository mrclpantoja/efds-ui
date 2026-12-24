declare module 'virtual:eds-css-sizes' {
  export const recipes: readonly { name: string; files: string[]; bytes: number | null }[];
  export const full: number | null;
}
