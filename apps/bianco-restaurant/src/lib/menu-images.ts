// Every photo in menu-dishes has a version with the background removed, named <dish>-cutout.webp.
export function resolveMenuImage(path: string | null | undefined) {
  if (!path) return null;
  const file = path.replace(/^\/+/, '');
  return import.meta.env.BASE_URL + (file.startsWith('menu-dishes/') ? file.replace(/\.[^.]+$/, '-cutout.webp') : file);
}

export function isMenuCutoutImage(path: string | null | undefined) {
  return Boolean(path?.includes('-cutout.webp'));
}
