// A file from public/. BASE_URL is "/" locally and "/<repo>/" on GitHub Pages.
export function publicFile(path: string): string {
  return `${import.meta.env.BASE_URL}${path}`;
}
