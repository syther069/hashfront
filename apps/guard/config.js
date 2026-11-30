// The sites this Guard protects, and the Hashfront feed of each. Add a protocol by adding an entry here, then run
// `npm run guard:manifest` so manifest.json lists the same sites (a unit test fails while the two differ).
// Tests replace this file in a temporary copy of the extension.
self.HF_CONFIG = {
  sites: [
    {
      name: "HashSwap (Hashfront demo)",
      origin: "https://hashswap-demo.vercel.app",
      statusUrl: "https://hashfront-status.vercel.app/api/status",
      verifiedCopyUrl: "https://4-2-409.tapekit.org/",
      statusPageUrl: "https://hashfront-status.vercel.app/",
    },
  ],
};
