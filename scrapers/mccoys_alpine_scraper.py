#!/usr/bin/env python3
"""
McCoy's Building Supply (Alpine, TX) Full-Catalog Scraper
---------------------------------------------------------
Crawls McCoy's catalog locked to the Alpine, TX store (ZIP 79830), captures both
in-stock yard inventory and 0-stock / special-order ship-to-store items, computes
normalized unit costs ($/lin ft, $/board ft, $/sq ft), and exports CSV + JSON
for Google Sheets and Fieldcraft BOM optimization.

Setup on macOS:
    python3 -m venv .venv && source .venv/bin/activate
    pip install playwright
    playwright install chromium

Usage:
    # Scrape all 28 core building categories (default)
    python3 mccoys_alpine_scraper.py

    # Discover and scrape EVERY category on mccoys.com/shop
    python3 mccoys_alpine_scraper.py --discover-all

    # Resume an interrupted run
    python3 mccoys_alpine_scraper.py --resume

    # Run with a visible browser window (useful if bot protection triggers)
    python3 mccoys_alpine_scraper.py --headed

    # Run offline parser verification tests
    python3 mccoys_alpine_scraper.py --self-test
"""

from __future__ import annotations

import argparse
import csv
import json
import re
import sys
import time
from dataclasses import asdict, dataclass
from datetime import datetime, timezone
from pathlib import Path
from typing import Any
from urllib.parse import urljoin, urlparse, parse_qs, urlencode, urlunparse

ALPINE_STORE_URL = "https://www.mccoys.com/stores/alpine-tx"
SHOP_ROOT_URL = "https://www.mccoys.com/shop"
ALPINE_ZIP = "79830"

# Verified McCoy's building-materials category seeds
SEED_CATEGORIES: list[tuple[str, str]] = [
    ("Dimensional Lumber", "https://www.mccoys.com/shop/c/103116103105000000/dimensional-lumber"),
    ("Pressure-Treated Lumber", "https://www.mccoys.com/shop/c/103116103114000000/pressure-treated-lumber"),
    ("Engineered Wood (LVL)", "https://www.mccoys.com/shop/c/103116102000000000/engineered-wood-products-ewp"),
    ("OSB", "https://www.mccoys.com/shop/c/103116103111000000/oriented-strand-board-osb"),
    ("Plywood", "https://www.mccoys.com/shop/c/103116106101000000/plywood"),
    ("Drywall", "https://www.mccoys.com/shop/c/103108102000000000/drywall"),
    ("Siding", "https://www.mccoys.com/shop/c/103127000000000000/siding"),
    ("Roof Panels", "https://www.mccoys.com/shop/c/103120104104000000/roof-panels"),
    ("Roofing Underlayments", "https://www.mccoys.com/shop/c/103120105000000000/roofing-underlayments"),
    ("Roof Flashing & Trim", "https://www.mccoys.com/shop/c/103120103000000000/roof-flashing"),
    ("Insulation & Wrap", "https://www.mccoys.com/shop/c/103113000000000000/insulation-accessories"),
    ("Foundation & Concrete", "https://www.mccoys.com/shop/c/103105000000000000/concrete-masonry"),
    ("Windows", "https://www.mccoys.com/shop/c/103106109000000000/windows"),
    ("Entry Doors", "https://www.mccoys.com/shop/c/103106102103000000/entry-doors"),
    ("Patio Doors", "https://www.mccoys.com/shop/c/103106104102000000/patio-doors"),
    ("Joist Hangers", "https://www.mccoys.com/shop/c/103102108000000000/joist-hangers"),
    ("Post Bases", "https://www.mccoys.com/shop/c/103102116000000000"),
    ("Hurricane Ties & Straps", "https://www.mccoys.com/shop/c/103102101000000000"),
    ("Collated Nails & Staples", "https://www.mccoys.com/shop/c/105105104000000000/collated-nails-staples"),
    ("Joint Compound", "https://www.mccoys.com/shop/c/103118109112000000/joint-compound"),
    ("Electrical Panels", "https://www.mccoys.com/shop/c/103109103105000000/panel-boxes-disconnects-meters-switches"),
    ("Circuit Breakers", "https://www.mccoys.com/shop/c/103109103102000000/circuit-breakers"),
    ("Romex & UF-B Wire", "https://www.mccoys.com/shop/c/103109117103000000"),
    ("PEX Pipe", "https://www.mccoys.com/shop/c/103119107101112000"),
    ("PVC DWV & Sch 40 Pipe", "https://www.mccoys.com/shop/c/103119107101115000"),
    ("Tank Water Heaters", "https://www.mccoys.com/shop/c/103119117102000000"),
    ("Vinyl Flooring", "https://www.mccoys.com/shop/c/107105115000000000/vinyl-flooring"),
    ("Laminate Flooring", "https://www.mccoys.com/shop/c/107105112000000000/laminated-flooring-accessories"),
]


@dataclass
class CatalogItem:
    sku: str
    category: str
    title: str
    price: float | None
    price_note: str
    bulk_price: float | None
    bulk_min_qty: int | None
    in_stock_qty: int | None
    ship_to_store_qty: int | None
    availability: str
    length_ft: float | None
    board_feet: float | None
    area_sqft: float | None
    price_per_lf: float | None
    price_per_bf: float | None
    bulk_price_per_bf: float | None
    price_per_sqft: float | None
    bulk_price_per_sqft: float | None
    product_url: str
    category_url: str
    scraped_at: str


def parse_price(text: str | None) -> float | None:
    if not text:
        return None
    m = re.search(r"\$\s*([0-9][0-9,]*\.?\d*)", str(text))
    if not m:
        return None
    try:
        return round(float(m.group(1).replace(",", "")), 2)
    except ValueError:
        return None


def parse_lumber_dimensions(title: str) -> tuple[float | None, float | None]:
    """
    Extract (length_ft, board_feet) from dimensional lumber titles like:
    '2x8x20 #2 SYP Lumber', '2" x 6" x 18\' Prime', '4x4x8 PT Post'
    """
    m = re.search(
        r'(?<!\d)(\d+(?:\.\d+)?)\s*["\']?\s*[xX×]\s*(\d+(?:\.\d+)?)\s*["\']?\s*[xX×]\s*(\d+(?:\.\d+)?)\s*(?:\'|ft|foot)?(?!\d)',
        title,
    )
    if not m:
        return None, None
    t_in, w_in, l_ft = float(m.group(1)), float(m.group(2)), float(m.group(3))
    # Guard against sheet dimensions like 4x8x0.5 or tiny hardware specs
    if t_in > 12 or w_in > 24 or l_ft < 4 or l_ft > 32:
        return None, None
    bf = round((t_in * w_in * l_ft) / 12.0, 3)
    return l_ft, bf


def parse_area_sqft(title: str) -> float | None:
    """
    Extract coverage area in sq ft from panels, roofing, siding, or insulation:
    - Explicit sq ft: '106.56 sq ft', '1,000 sq. ft.', '1000 sf'
    - Sheet sizes: '4x8', '4\' x 12\'', '4 ft x 8 ft'
    - Metal panels: '36" x 20\'', '20\' x 36"'
    """
    explicit = re.search(
        r"(\d[\d,]*(?:\.\d+)?)\s*(?:sq\.?\s*ft\.?|sqft|sf)\b", title, re.IGNORECASE
    )
    if explicit:
        return round(float(explicit.group(1).replace(",", "")), 2)

    # Metal panel width in inches x length in feet (either order)
    in_by_ft = re.search(
        r'(\d+(?:\.\d+)?)\s*"\s*[xX×]\s*(\d+(?:\.\d+)?)\s*\'', title
    )
    if in_by_ft:
        w_in, l_ft = float(in_by_ft.group(1)), float(in_by_ft.group(2))
        return round((w_in / 12.0) * l_ft, 2)

    ft_by_in = re.search(
        r'(\d+(?:\.\d+)?)\s*\'\s*[xX×]\s*(\d+(?:\.\d+)?)\s*"', title
    )
    if ft_by_in:
        l_ft, w_in = float(ft_by_in.group(1)), float(ft_by_in.group(2))
        return round((w_in / 12.0) * l_ft, 2)

    # Standard panel sheet feet x feet (e.g. 4x8, 4x9, 4x10, 4x12)
    sheet = re.search(
        r'(?<!\d)(\d+(?:\.\d+)?)\s*(?:\'|ft)?\s*[xX×]\s*(\d+(?:\.\d+)?)\s*(?:\'|ft)?(?!\s*[xX×\d])',
        title,
        re.IGNORECASE,
    )
    if sheet:
        a, b = float(sheet.group(1)), float(sheet.group(2))
        if (a in (2, 3, 4, 5) and 4 <= b <= 16) or (b in (2, 3, 4, 5) and 4 <= a <= 16):
            return round(a * b, 2)

    return None


def enrich_item(raw: dict[str, Any], category: str, category_url: str) -> CatalogItem:
    title = (raw.get("title") or "").strip()
    price = raw.get("price") if isinstance(raw.get("price"), (int, float)) else parse_price(raw.get("price_text"))
    bulk_price = raw.get("bulk_price") if isinstance(raw.get("bulk_price"), (int, float)) else parse_price(raw.get("bulk_price_text"))
    price_note = raw.get("price_note") or ("See Price in Cart" if price is None and "cart" in (raw.get("price_text") or "").lower() else "")

    cat_lower = category.lower()
    is_lumber = any(k in cat_lower for k in ("lumber", "engineered wood", "lvl"))
    is_area = any(k in cat_lower for k in ("osb", "plywood", "drywall", "siding", "roof", "insulation", "flooring", "underlayment"))

    length_ft, board_feet = parse_lumber_dimensions(title) if is_lumber else (None, None)
    area_sqft = parse_area_sqft(title) if is_area else None

    price_per_lf = round(price / length_ft, 4) if (price and length_ft) else None
    price_per_bf = round(price / board_feet, 4) if (price and board_feet) else None
    bulk_price_per_bf = round(bulk_price / board_feet, 4) if (bulk_price and board_feet) else None
    price_per_sqft = round(price / area_sqft, 4) if (price and area_sqft) else None
    bulk_price_per_sqft = round(bulk_price / area_sqft, 4) if (bulk_price and area_sqft) else None

    return CatalogItem(
        sku=str(raw.get("sku") or "").strip(),
        category=category,
        title=title,
        price=price,
        price_note=price_note,
        bulk_price=bulk_price,
        bulk_min_qty=raw.get("bulk_min_qty"),
        in_stock_qty=raw.get("in_stock_qty"),
        ship_to_store_qty=raw.get("ship_to_store_qty"),
        availability=(raw.get("availability") or "").strip(),
        length_ft=length_ft,
        board_feet=board_feet,
        area_sqft=area_sqft,
        price_per_lf=price_per_lf,
        price_per_bf=price_per_bf,
        bulk_price_per_bf=bulk_price_per_bf,
        price_per_sqft=price_per_sqft,
        bulk_price_per_sqft=bulk_price_per_sqft,
        product_url=raw.get("product_url") or "",
        category_url=category_url,
        scraped_at=datetime.now(timezone.utc).isoformat(timespec="seconds"),
    )


def with_page_param(url: str, page_num: int) -> str:
    parsed = urlparse(url)
    qs = parse_qs(parsed.query)
    qs["page"] = [str(page_num)]
    return urlunparse(parsed._replace(query=urlencode(qs, doseq=True)))


def lock_alpine_store(page: Any) -> None:
    """Lock the browser session to McCoy's Alpine, TX store."""
    print(f"[store] Navigating to {ALPINE_STORE_URL} ...")
    page.goto(ALPINE_STORE_URL, wait_until="domcontentloaded", timeout=45000)
    page.wait_for_timeout(2000)

    # Try common "Make My Store" / "Shop This Store" button labels
    for label in ("Make This My Store", "Set as My Store", "Shop This Store", "Select Store"):
        btn = page.get_by_role("button", name=re.compile(label, re.I))
        if btn.count() > 0:
            btn.first.click()
            page.wait_for_timeout(1500)
            print(f"[store] Locked Alpine, TX via button '{label}'.")
            return

    # Fallback: check if Alpine is already selected in header
    header_text = page.locator("header").inner_text(timeout=5000) if page.locator("header").count() else ""
    if "alpine" in header_text.lower():
        print("[store] Header confirms Alpine, TX is active.")
    else:
        print("[store] Warning: Could not confirm store button click; verify store cookie if prices look off.")


def discover_all_categories(page: Any) -> list[tuple[str, str]]:
    """Crawl mccoys.com/shop to discover all /shop/c/<id>/... category links."""
    print(f"[discover] Scanning {SHOP_ROOT_URL} for all categories ...")
    page.goto(SHOP_ROOT_URL, wait_until="domcontentloaded", timeout=45000)
    page.wait_for_timeout(2000)

    links = page.eval_on_selector_all(
        'a[href*="/shop/c/"]',
        """els => els.map(a => ({
            text: (a.innerText || a.getAttribute('aria-label') || '').trim(),
            href: a.href
        }))""",
    )
    seen: dict[str, tuple[str, str]] = {}
    for name, url in SEED_CATEGORIES:
        seen[url.rstrip("/")] = (name, url)
    for link in links:
        href = (link.get("href") or "").split("?")[0].rstrip("/")
        text = re.sub(r"\s+", " ", link.get("text") or "").strip()
        if "/shop/c/" in href and href not in seen:
            seen[href] = (text or href.rsplit("/", 1)[-1], href)

    print(f"[discover] Found {len(seen)} unique category URLs.")
    return list(seen.values())


def extract_products_from_dom(page: Any) -> list[dict[str, Any]]:
    """
    Extract product cards from the rendered category page DOM.
    Uses resilient semantic/text selectors so minor CSS class renames don't break it.
    """
    return page.evaluate(
        """() => {
            const items = [];
            const seenUrls = new Set();
            const links = Array.from(document.querySelectorAll('a[href*="/shop/p/"]'));

            for (const a of links) {
                const url = a.href.split('?')[0];
                if (seenUrls.has(url)) continue;

                // Walk up to the enclosing product card container
                let card = a.closest('article, li, [class*="product"], [class*="card"], [data-testid*="product"]');
                if (!card) card = a.parentElement?.parentElement;
                if (!card) continue;

                const text = (card.innerText || '').trim();
                if (!text || text.length < 10) continue;
                seenUrls.add(url);

                // SKU from URL (/shop/p/<sku>/...) or text
                const skuUrlMatch = url.match(/\\/shop\\/p\\/([^\\/]+)/i);
                const skuTextMatch = text.match(/(?:Item|SKU|#)\\s*[:#]?\\s*([A-Z0-9-]{4,24})/i);
                const sku = (skuUrlMatch && skuUrlMatch[1]) || (skuTextMatch && skuTextMatch[1]) || '';

                // Title: prefer heading or link text
                const heading = card.querySelector('h2, h3, h4, [class*="title"], [class*="name"]');
                const title = (heading?.innerText || a.innerText || '').replace(/\\s+/g, ' ').trim();

                // Prices
                const priceMatches = text.match(/\\$\\s*[0-9][0-9,]*\\.\\d{2}/g) || [];
                const price_text = priceMatches[0] || (text.toLowerCase().includes('see price in cart') ? 'See Price in Cart' : '');
                const bulk_price_text = priceMatches.length > 1 ? priceMatches[1] : '';

                // Bulk quantity threshold (e.g. "Buy 24+ for $13.93")
                const bulkQtyMatch = text.match(/(?:buy|order|qty)?\\s*(\\d+)\\s*\\+/i);
                const bulk_min_qty = bulkQtyMatch ? parseInt(bulkQtyMatch[1], 10) : null;

                // Stock counts
                const inStockMatch = text.match(/(\\d[\\d,]*)\\s*in stock/i);
                const shipMatch = text.match(/(\\d[\\d,]*)\\s*(?:available\\s+to\\s+order|ship\\s*to\\s*store|special\\s*order)/i);
                const in_stock_qty = inStockMatch ? parseInt(inStockMatch[1].replace(/,/g, ''), 10) : (text.match(/out of stock/i) ? 0 : null);
                const ship_to_store_qty = shipMatch ? parseInt(shipMatch[1].replace(/,/g, ''), 10) : null;

                let availability = 'Unknown';
                if (in_stock_qty && in_stock_qty > 0) availability = 'In Stock';
                else if (ship_to_store_qty && ship_to_store_qty > 0) availability = 'Ship to Store';
                else if (/ship to store|special order|available to order/i.test(text)) availability = 'Ship to Store';
                else if (/out of stock/i.test(text)) availability = 'Out of Stock';

                items.push({
                    sku,
                    title,
                    price_text,
                    bulk_price_text,
                    bulk_min_qty,
                    in_stock_qty,
                    ship_to_store_qty,
                    availability,
                    product_url: url,
                });
            }
            return items;
        }"""
    )


def scrape_category(page: Any, category: str, category_url: str, delay_sec: float, max_pages: int) -> list[CatalogItem]:
    collected: dict[str, CatalogItem] = {}
    for page_num in range(1, max_pages + 1):
        target_url = category_url if page_num == 1 else with_page_param(category_url, page_num)
        page.goto(target_url, wait_until="domcontentloaded", timeout=45000)
        page.wait_for_timeout(1500)

        # Scroll to trigger lazy-loaded product cards
        page.evaluate("window.scrollTo(0, document.body.scrollHeight)")
        page.wait_for_timeout(800)

        raw_items = extract_products_from_dom(page)
        if not raw_items:
            break

        new_count = 0
        for raw in raw_items:
            item = enrich_item(raw, category, category_url)
            key = item.sku or item.product_url
            if key and key not in collected:
                collected[key] = item
                new_count += 1

        print(f"  [{category}] page {page_num}: +{new_count} new (total {len(collected)})")
        if new_count == 0:
            break

        # Stop if there is no enabled Next button / link
        has_next = page.locator('a[rel="next"], button:has-text("Next"):not([disabled]), a:has-text("Next")').count() > 0
        if not has_next and page_num > 1:
            break

        time.sleep(delay_sec)

    return list(collected.values())


def write_outputs(items: list[CatalogItem], out_dir: Path) -> None:
    out_dir.mkdir(parents=True, exist_ok=True)
    # Deduplicate by SKU (keep first seen)
    deduped: dict[str, CatalogItem] = {}
    for item in items:
        key = item.sku or item.product_url
        if key not in deduped:
            deduped[key] = item

    rows = [asdict(i) for i in deduped.values()]
    csv_path = out_dir / "mccoys_alpine_catalog.csv"
    json_path = out_dir / "mccoys_alpine_catalog.json"

    if rows:
        with csv_path.open("w", newline="", encoding="utf-8") as f:
            writer = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
            writer.writeheader()
            writer.writerows(rows)

    with json_path.open("w", encoding="utf-8") as f:
        json.dump(rows, f, indent=2)

    print(f"\n[done] Wrote {len(rows)} unique SKUs to:\n  - {csv_path}\n  - {json_path}")


def run_self_test() -> None:
    """Offline unit tests for dimension & unit-cost normalization."""
    lumber = enrich_item(
        {
            "sku": "010318",
            "title": "2x8x20 #2 Southern Yellow Pine Lumber",
            "price_text": "$16.39",
            "bulk_price_text": "$13.93",
            "bulk_min_qty": 24,
            "in_stock_qty": 0,
            "ship_to_store_qty": 120,
            "availability": "Ship to Store",
            "product_url": "https://www.mccoys.com/shop/p/010318",
        },
        "Dimensional Lumber",
        SEED_CATEGORIES[0][1],
    )
    assert lumber.length_ft == 20.0
    assert lumber.board_feet == 26.667
    assert round(lumber.price_per_bf or 0, 2) == 0.61
    assert round(lumber.bulk_price_per_bf or 0, 2) == 0.52

    panel = enrich_item(
        {
            "sku": "02103901",
            "title": 'Eclipse 7/16" 4x8 Radiant Barrier OSB',
            "price_text": "$12.49",
            "bulk_price_text": "$11.24",
            "product_url": "https://www.mccoys.com/shop/p/02103901",
        },
        "OSB",
        SEED_CATEGORIES[3][1],
    )
    assert panel.area_sqft == 32.0
    assert round(panel.price_per_sqft or 0, 2) == 0.39

    roof = enrich_item(
        {
            "sku": "07020154",
            "title": '26ga Galvalume R-Panel 20\' x 36"',
            "price_text": "$63.99",
            "product_url": "https://www.mccoys.com/shop/p/07020154",
        },
        "Roof Panels",
        SEED_CATEGORIES[7][1],
    )
    assert roof.area_sqft == 60.0
    assert round(roof.price_per_sqft or 0, 2) == 1.07

    insul = enrich_item(
        {
            "sku": "05010050",
            "title": "JM K1241 R-13 Fiberglass Batts 106.56 sq ft",
            "price_text": "$18.39",
            "product_url": "https://www.mccoys.com/shop/p/05010050",
        },
        "Insulation & Wrap",
        SEED_CATEGORIES[10][1],
    )
    assert insul.area_sqft == 106.56
    assert round(insul.price_per_sqft or 0, 2) == 0.17

    print("All offline parser and unit-cost normalization tests passed.")


def main() -> None:
    parser = argparse.ArgumentParser(description="Scrape McCoy's Alpine, TX catalog to CSV & JSON.")
    parser.add_argument("--discover-all", action="store_true", help="Discover and crawl every category on mccoys.com/shop")
    parser.add_argument("--headed", action="store_true", help="Launch visible Chromium window")
    parser.add_argument("--resume", action="store_true", help="Resume from checkpoint.jsonl in output dir")
    parser.add_argument("--delay", type=float, default=1.2, help="Seconds to pause between pages (default: 1.2)")
    parser.add_argument("--max-pages", type=int, default=60, help="Safety page cap per category (default: 60)")
    parser.add_argument("--out-dir", type=Path, default=Path("mccoys_alpine_out"), help="Output directory")
    parser.add_argument("--self-test", action="store_true", help="Run offline unit tests and exit")
    args = parser.parse_args()

    if args.self_test:
        run_self_test()
        return

    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        print("Playwright is not installed. Run:\n  pip install playwright && playwright install chromium", file=sys.stderr)
        sys.exit(1)

    args.out_dir.mkdir(parents=True, exist_ok=True)
    checkpoint_path = args.out_dir / "checkpoint.jsonl"
    completed_cats: set[str] = set()
    all_items: list[CatalogItem] = []

    if args.resume and checkpoint_path.exists():
        with checkpoint_path.open("r", encoding="utf-8") as f:
            for line in f:
                rec = json.loads(line)
                completed_cats.add(rec["category_url"])
                all_items.append(CatalogItem(**rec))
        print(f"[resume] Loaded {len(all_items)} items across {len(completed_cats)} completed categories.")

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=not args.headed)
        context = browser.new_context(
            viewport={"width": 1440, "height": 900},
            user_agent=(
                "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
                "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
            ),
        )
        page = context.new_page()

        lock_alpine_store(page)
        categories = discover_all_categories(page) if args.discover_all else SEED_CATEGORIES

        with checkpoint_path.open("a", encoding="utf-8") as ckpt:
            for idx, (cat_name, cat_url) in enumerate(categories, 1):
                if cat_url in completed_cats:
                    print(f"[{idx}/{len(categories)}] Skipping already-scraped: {cat_name}")
                    continue
                print(f"\n[{idx}/{len(categories)}] Scraping {cat_name} ({cat_url})")
                try:
                    cat_items = scrape_category(page, cat_name, cat_url, args.delay, args.max_pages)
                    for item in cat_items:
                        ckpt.write(json.dumps(asdict(item)) + "\n")
                    ckpt.flush()
                    all_items.extend(cat_items)
                except Exception as exc:
                    print(f"  [error] Failed on {cat_name}: {exc}", file=sys.stderr)

        browser.close()

    write_outputs(all_items, args.out_dir)


if __name__ == "__main__":
    main()
