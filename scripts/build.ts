import { build } from "bun";

async function buildSPA() {
  try {
    const result = await build({
      entrypoints: ["src/spa/entry.tsx"],
      outdir: "dist",
      target: "browser",
      format: "esm",
      splitting: false,
      sourcemap: "none",
      minify: true,
    });

    for (const output of result.outputs) {
      if (output.kind === "entry-point") {
        const code = await Bun.file(output.path).text();

        // Base64-encode the JS to avoid all HTML escaping issues
        const base64 = Buffer.from(code, "utf-8").toString("base64");
        const dataUri = `data:text/javascript;base64,${base64}`;

        const htmlShell = await Bun.file("public/index.html").text();

        const inlinedHtml = htmlShell.replace(
          '<script type="module" src="../src/spa/entry.tsx"></script>',
          `<script type="module" src="${dataUri}"></script>`
        );

        const tsContent = `export default ${JSON.stringify(inlinedHtml)};\n`;
        await Bun.write("src/spa-dist.ts", tsContent);

        console.log("Generated src/spa-dist.ts");
      }
    }
  } catch (err) {
    console.error("SPA build failed:", err);
    process.exit(1);
  }
}

buildSPA().catch((err) => {
  console.error(err);
  process.exit(1);
});
