export const crawlerPolicy = {
  discovery: [
    'Googlebot',
    'Googlebot-Image',
    'Bingbot',
    'Applebot',
    'OAI-SearchBot',
    'PerplexityBot',
  ],
  // Conservative initial training policy; the publisher can opt in independently.
  trainingBlocked: ['GPTBot', 'ClaudeBot', 'Google-Extended'],
  // Exclude the machine-readable search index from crawl discovery.
  excludedSpaces: ['/published-registry.json', '/*?*'],
}
