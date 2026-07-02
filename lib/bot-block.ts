// Matches user agents that self-identify as crawlers, scrapers, or AI
// agents/trainers (as virtually all well-behaved automated clients do).
// This is a courtesy/enforcement layer on top of robots.txt for bots that
// ignore it — it can't stop an adversarial scraper that deliberately
// spoofs a normal browser user agent, since nothing server-side reliably
// distinguishes that from a real browser.
const BOT_USER_AGENT_PATTERN =
  /bot|crawl|spider|slurp|archive\.org|scrapy|headless|phantomjs|selenium|puppeteer|playwright|facebookexternalhit|GPTBot|ChatGPT-User|CCBot|ClaudeBot|Claude-Web|anthropic-ai|PerplexityBot|Bytespider|Diffbot|cohere-ai|Omgilibot|Amazonbot|Google-Extended|Applebot-Extended/i;

// Deliberately does NOT block on a missing/empty user agent — some
// legitimate infrastructure (uptime monitors, load balancer health
// checks) omits it, and mistaking those for bots would risk the host
// platform seeing the app as down.
export function isBlockedBot(userAgent: string | null): boolean {
  if (!userAgent) {
    return false;
  }
  return BOT_USER_AGENT_PATTERN.test(userAgent);
}
