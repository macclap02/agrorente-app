export function pathCrop(id: string) {
  return '/cultures/' + encodeURIComponent(id || '')
}
