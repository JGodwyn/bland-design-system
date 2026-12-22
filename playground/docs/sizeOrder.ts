const sizes = ['3xs', '2xs', 'xs', 'sm', 'md', 'lg', 'xl', '2xl', '3xl'];

/**
 * A size prop's options from small to large (Godwin 2026-12-22); any other list comes back as it is. TypeScript hands
 * union members over in the order it first met them anywhere, which put xs after md.
 */
export function bySize<T extends string | boolean>(options: T[]): T[] {
  const at = (o: T) => sizes.indexOf(String(o));
  return options.every((o) => at(o) >= 0) ? [...options].sort((a, b) => at(a) - at(b)) : options;
}
