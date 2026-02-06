import json
import os
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DB_DIR = ROOT / "database"
OUT_DIR = ROOT / "resources"


def slug_to_label(slug: str) -> str:
    return slug.replace("-", " ").title()


def read_entries():
    entries = []
    for path in sorted(DB_DIR.glob("*.json")):
        with path.open("r", encoding="utf-8") as file:
            try:
                entry = json.load(file)
            except json.JSONDecodeError:
                continue
            entry["_path"] = path.as_posix()
            entries.append(entry)
    return entries


def ensure_dir(path: Path):
    path.mkdir(parents=True, exist_ok=True)


def rel_styles(depth: int) -> str:
    return "../" * depth + "assets/style.css"


def html_head(title: str, description: str, keywords: str, depth: int) -> str:
    return f"""<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>{title}</title>
    <meta name="description" content="{description}" />
    <meta name="keywords" content="{keywords}" />
    <link rel="stylesheet" href="{rel_styles(depth)}" />
  </head>
  <body>
    <header class="site-header">
      <div class="top-bar container">
        <div class="logo">Pet2AI</div>
      </div>
    </header>
    <main class="container">
"""


def html_footer() -> str:
    return """    </main>
    <footer class="site-footer">
      <div class="container">
        <div class="footer-bottom">
          © 2026 • Pet2AI - AI Pet Memorial Gift &amp; Story Creator • All rights
          reserved.
        </div>
      </div>
    </footer>
  </body>
</html>
"""


def render_city_list(entries, country_slug):
    grouped = {}
    for entry in entries:
        if entry["place"]["country_slug"] != country_slug:
            continue
        province = (
            entry["place"].get("province_code")
            or entry["place"].get("province_slug")
            or "Other"
        )
        grouped.setdefault(province, []).append(
            {
                "name": entry["place"]["city_name"],
                "slug": entry["place"]["city_slug"],
            }
        )

    groups = []
    for province, cities in grouped.items():
        unique = {}
        for city in cities:
            unique[city["name"]] = city
        groups.append(
            {
                "province": province,
                "cities": sorted(unique.values(), key=lambda item: item["name"]),
            }
        )

    groups.sort(key=lambda item: item["province"])
    total = sum(len(group["cities"]) for group in groups)

    group_html = "\n".join(
        [
            f"""        <div class="city-group">
          <h3>{group["province"]}</h3>
          <ul>
{''.join([f'            <li><a href="./{city["slug"]}/">{city["name"]}</a></li>' for city in group["cities"]])}
          </ul>
        </div>"""
            for group in groups
        ]
    )

    return total, group_html


def render_city_footer(entries, country_slug):
    cities = sorted(
        {
            entry["place"]["city_name"]: entry["place"]["city_slug"]
            for entry in entries
            if entry["place"]["country_slug"] == country_slug
        }.items(),
        key=lambda item: item[0],
    )
    links = " ".join(
        [f'<a href="./{slug}/">{name}</a>' for name, slug in cities]
    )
    return links


def render_country_page(entries, country_slug, country_name):
    title = f"Lost &amp; Found Pet Resources — {country_name}"
    description = (
        f"Open-source shelter and rescue database for {country_name}. "
        "Find verified city resources to help reunite lost pets."
    )
    keywords = (
        "lost pet resources, shelter database, rescue database, "
        f"{country_name}, open source"
    )
    head = html_head(title, description, keywords, depth=2)
    total, list_html = render_city_list(entries, country_slug)
    footer_links = render_city_footer(entries, country_slug)

    body = f"""      <section class="hero">
        <h1>Lost &amp; Found Pet Resources — {country_name}</h1>
        <p class="hero-subtitle">Open-source shelter &amp; rescue database</p>
        <p class="hero-copy">
          Choose a city to see verified shelters, rescues, and community groups
          that help reunite lost pets.
        </p>
      </section>

      <section class="city-list" id="cityListSection">
        <div class="city-list-header">
          <h2 id="cityListTitle">Cities</h2>
          <span class="city-count" id="cityListCount">({total})</span>
        </div>
        <div class="city-list-grid" id="cityList">
{list_html}
        </div>
      </section>

      <section class="how-to">
        <h2>Help keep the database accurate</h2>
        <p>
          This open database is AI-generated and community-updated. Please help
          us correct or improve the data via
          <a href="https://github.com/highscore-ai/pet2ai" target="_blank" rel="noreferrer">
            GitHub
          </a>
          or <a href="mailto:support@pet2.ai">support@pet2.ai</a>.
        </p>
        <p>
          Learn about the free Pet2AI Lost &amp; Found service:
          <a href="https://pet2.ai/lostfound" target="_blank" rel="noreferrer">
            https://pet2.ai/lostfound
          </a>
        </p>
      </section>

      <section class="footer-cities">
        <h3>More cities</h3>
        <div class="footer-city-links">
          {footer_links}
        </div>
      </section>
"""
    return head + body + html_footer()


def render_city_page(entry):
    place = entry["place"]
    city = place["city_name"]
    country = place["country_name"]
    title = f"Lost &amp; Found Pet Resources — {city}, {country}"
    description = (
        f"Verified shelters, rescues, and community groups in {city}. "
        "Open-source database for lost and found pets."
    )
    keywords = (
        "lost pet resources, shelter database, rescue database, "
        f"{city}, {country}"
    )

    head = html_head(title, description, keywords, depth=3)

    org_rows = "\n".join(
        [
            f"""        <div class="organization">
          <h4>{org.get("name", "Organization")}</h4>
          <div class="organization-details">
            {"<span>Website: <a href='" + org["website_url"] + "' target='_blank' rel='noreferrer'>" + org["website_url"] + "</a></span>" if org.get("website_url") else ""}
            {"<span>Phone: " + org["phone"] + "</span>" if org.get("phone") else ""}
            {"<span>Email: <a href='mailto:" + org["email"] + "'>" + org["email"] + "</a></span>" if org.get("email") else ""}
            {"<span>Address: " + org["address_text"] + "</span>" if org.get("address_text") else ""}
          </div>
        </div>"""
            for org in entry.get("organizations", [])
        ]
    )

    groups = entry.get("facebook_groups", []) + entry.get("social_groups", [])
    groups_html = ""
    if groups:
        groups_html = "\n".join([f"          <li>{group}</li>" for group in groups])
        groups_html = f"""      <section class="groups">
        <h5>Community groups</h5>
        <ul>
{groups_html}
        </ul>
      </section>"""

    body = f"""      <section class="hero">
        <h1>Lost &amp; Found Pet Resources — {city}, {country}</h1>
        <p class="hero-subtitle">Open-source shelter &amp; rescue database</p>
        <p class="hero-copy">
          Use this list to decide who to contact first. Start with official city
          services and urgent care clinics, then expand to rescues and community
          groups.
        </p>
      </section>

      <section class="results">
        <article class="result-card">
          <div class="result-header">
            <h3>Verified shelters, rescues &amp; animal services</h3>
          </div>
{org_rows}
        </article>
      </section>

{groups_html}

      <section class="how-to">
        <h2>Need more help?</h2>
        <p>
          Learn about the free Pet2AI Lost &amp; Found service:
          <a href="https://pet2.ai/lostfound" target="_blank" rel="noreferrer">
            https://pet2.ai/lostfound
          </a>
        </p>
        <p>
          This open database is AI-generated and community-updated. Please help
          us correct or improve the data via
          <a href="https://github.com/highscore-ai/pet2ai" target="_blank" rel="noreferrer">
            GitHub
          </a>
          or <a href="mailto:support@pet2.ai">support@pet2.ai</a>.
        </p>
      </section>
"""
    return head + body + html_footer()


def render_resources_index(entries):
    countries = {}
    for entry in entries:
        place = entry["place"]
        countries.setdefault(place["country_slug"], place["country_name"])
    country_links = "\n".join(
        [
            f'        <li><a href="./{slug}/">{name}</a></li>'
            for slug, name in sorted(countries.items(), key=lambda item: item[1])
        ]
    )

    title = "Lost &amp; Found Pet Resources | Open Source Database"
    description = (
        "Open-source shelter and rescue database with verified city resources "
        "for lost and found pets. Community-updated and free to use."
    )
    keywords = "lost pet resources, shelter database, rescue database, open source"
    head = html_head(title, description, keywords, depth=1)
    body = f"""      <section class="hero">
        <h1>Lost &amp; Found Pet Resources</h1>
        <p class="hero-subtitle">Open-source shelter &amp; rescue database</p>
        <ul class="hero-list">
          <li>
            Learn about the free Pet2AI Lost &amp; Found service:
            <a href="https://pet2.ai/lostfound" target="_blank" rel="noreferrer">
              https://pet2.ai/lostfound
            </a>
          </li>
          <li>
            Why this database exists: when a pet is lost, the first hours matter.
            We provide a fast, organized list of local shelters, rescues, and
            groups so people can act immediately.
          </li>
          <li>
            Value to the community: open data, free access, and city-level
            coverage that anyone can reuse, audit, and improve.
          </li>
          <li>
            This open database is AI-generated and community-updated. Please
            help us correct or improve the data via
            <a href="https://github.com/highscore-ai/pet2ai" target="_blank" rel="noreferrer">
              GitHub
            </a>
            or <a href="mailto:support@pet2.ai">support@pet2.ai</a>.
          </li>
        </ul>
      </section>

      <section class="city-list">
        <div class="city-list-header">
          <h2>Countries</h2>
        </div>
        <div class="city-list-grid">
          <div class="city-group">
            <ul>
{country_links}
            </ul>
          </div>
        </div>
      </section>
"""
    return head + body + html_footer()


def write_page(path: Path, content: str):
    ensure_dir(path.parent)
    with path.open("w", encoding="utf-8") as file:
        file.write(content)


def main():
    entries = read_entries()
    ensure_dir(OUT_DIR)

    # resources index
    write_page(OUT_DIR / "index.html", render_resources_index(entries))

    # country and city pages
    countries = {}
    for entry in entries:
        place = entry["place"]
        countries.setdefault(place["country_slug"], place["country_name"])

    for country_slug, country_name in countries.items():
        write_page(
            OUT_DIR / country_slug / "index.html",
            render_country_page(entries, country_slug, country_name),
        )

    for entry in entries:
        place = entry["place"]
        country_slug = place["country_slug"]
        city_slug = place["city_slug"]
        write_page(
            OUT_DIR / country_slug / city_slug / "index.html",
            render_city_page(entry),
        )


if __name__ == "__main__":
    main()
