export function parseLinkHeader(header: string | null) {
  if (header === null || header.length === 0) {
    return {};
  }

  // Split parts by comma
  const parts = header.split(",");
  const links: Partial<Record<string, string>> = {};
  // Parse each part into a named link
  for (const part of parts) {
    const section = part.split(";");
    if (section.length !== 2) continue;
    const url = section[0]!.replace(/<(.*)>/, "$1").trim();
    const tag = section[1]!.replace(/rel="(.*)"/, "$1").trim();
    links[tag] = url;
  }

  return links;
}
