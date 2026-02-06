## Contributing to the Shelter Database

Thank you for helping keep this data accurate and useful.

### Quick ways to help

- Open a GitHub issue with updates or additions
- Email `support@pet2.ai` for urgent corrections

### Update the data directly

1. Find the city file in `database/`, e.g. `database/california_garden-grove.json`.
2. Update or add organizations, phone numbers, email, and address details.
3. Keep the JSON schema consistent with other files.
4. Submit a pull request.

### Adding a new city

1. Create a new file in `database/` using this naming format:
   `country_or_province_city-slug.json` (example: `ontario_toronto.json`).
2. Fill in the required `place` fields.
3. Add the new filename to `data/index.json`.

### Data accuracy guidelines

- Prefer official shelter/rescue websites.
- Verify phone numbers and email addresses.
- Remove organizations that are closed or no longer active.

### Format questions

If you are unsure about the JSON schema, open an issue and we can help.
