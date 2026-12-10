const urls = process.argv.slice(2);

for (const u of urls) {
  try {
    const r = await fetch(u, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; IntelligenceDeskVerifier/1.0)' },
      redirect: 'follow'
    });
    const html = await r.text();
    const title = (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1]?.replace(/\s+/g, ' ').trim();
    const desc = (
      html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i) ||
      html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+name=["']description["']/i) ||
      []
    )[1];
    const ogImg = (
      html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i) ||
      html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i) ||
      []
    )[1];
    console.log(JSON.stringify({ url: u, finalUrl: r.url, status: r.status, title, desc, ogImg }));
  } catch (e) {
    console.log(JSON.stringify({ url: u, error: e.message }));
  }
}
