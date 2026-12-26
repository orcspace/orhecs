// A folder may be a separate line or a quoted prefix before the request.
export function address(text: string) {
  const paths: string[] = [];
  const lines = text.trim().split(/\r?\n/);
  while (lines.length) {
    const line = lines[0].trim();
    const quoted = /^["«\x60]([a-z]:[\\/][^"»\x60]*)["»\x60]\s*(.*)$/i.exec(
      line,
    );
    if (quoted) {
      paths.push(quoted[1]);
      lines.shift();
      if (quoted[2]) {
        lines.unshift(quoted[2]);
        break;
      }
    } else if (/^[a-z]:[\\/]/i.test(line)) {
      if (lines.length > 1) {
        paths.push(line);
        lines.shift();
      } else {
        const lastSlash = Math.max(
          line.lastIndexOf("/"),
          line.lastIndexOf("\\"),
        );
        const boundary = line.indexOf(" ", lastSlash);
        paths.push(boundary < 0 ? line : line.slice(0, boundary));
        lines[0] = boundary < 0 ? "" : line.slice(boundary + 1);
        break;
      }
    } else break;
  }
  return { paths: [...new Set(paths)], prompt: lines.join("\n").trim() };
}
