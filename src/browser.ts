// Cross-platform browser opener
export async function openBrowser(url: string): Promise<boolean> {
  const platform = process.platform;
  const command =
    platform === "darwin"
      ? "open"
      : platform === "win32"
        ? "start"
        : "xdg-open";

  try {
    const proc = Bun.spawn([command, url], {
      detached: true,
      stdio: ["ignore", "ignore", "ignore"],
    });
    return proc.pid > 0;
  } catch {
    return false;
  }
}
