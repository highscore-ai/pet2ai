## Lost & Found Pet Resources (Open Database)

Open source database of verified shelters, rescues, and community groups to help
people reconnect with lost pets quickly. It focuses on fast, organized access
to local resources when every minute matters.

### What is included

- City-level JSON data under `database/`
- A static GitHub Pages site in `index.html` + `assets/`
- A generated multi-page site under `resources/`
- A lightweight data index in `data/index.json`

### GitHub Pages setup

1. Push this repo to GitHub.
2. Go to **Settings → Pages**.
3. Set **Source** to the `main` branch and `/ (root)`.
4. Save. Your site will appear at `https://highscore-ai.github.io/pet2ai/`.

### Generate country & city pages

Country and city pages are generated from the JSON database. Run:

```
python3 scripts/generate_pages.py
```

This creates:

- `/resources/` (countries list)
- `/resources/{country}/` (city list)
- `/resources/{country}/{city}/` (city details)

### Repo URL and support email

Edit `data/config.json` if you need to change the GitHub URL or support email.

### Project links

- GitHub repository: `https://github.com/highscore-ai/pet2ai`
- Pet2AI Lost &amp; Found service: `https://pet2.ai/lostfound`

### Contributing

See `CONTRIBUTING.md` for data format and update instructions.

### Data format (per city)

Each file in `database/` follows this schema:

```
{
  "place": {
    "country_code": "US",
    "country_slug": "united-states",
    "province_code": "CA",
    "province_slug": "california",
    "city_name": "Garden Grove",
    "city_slug": "garden-grove",
    "canonical_path": "/united-states/california/garden-grove",
    "country_name": "United States"
  },
  "organizations": [
    {
      "name": "Garden Grove Animal Care Services",
      "website_url": "https://ggcity.org/animal-care",
      "phone": "(714) 741-5565",
      "email": "animalcare@ggcity.org",
      "address_text": "13802 Newhope Street, Garden Grove, CA 92840"
    }
  ],
  "facebook_groups": ["Group Name"],
  "social_groups": []
}
```
