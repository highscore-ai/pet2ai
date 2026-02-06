const state = {
  config: {
    repo_url: "",
    support_email: "support@pet2.ai",
  },
  allEntries: [],
  filteredEntries: [],
};

const dom = {
  repoLink: document.getElementById("repoLink"),
  searchInput: document.getElementById("searchInput"),
  countrySelect: document.getElementById("countrySelect"),
  provinceSelect: document.getElementById("provinceSelect"),
  citySelect: document.getElementById("citySelect"),
  clearFilters: document.getElementById("clearFilters"),
  statusMessage: document.getElementById("statusMessage"),
  results: document.getElementById("results"),
  cityListSection: document.getElementById("cityListSection"),
  cityList: document.getElementById("cityList"),
  cityListTitle: document.getElementById("cityListTitle"),
  cityListCount: document.getElementById("cityListCount"),
};

const tabButtons = Array.from(document.querySelectorAll(".tab-button"));

const normalize = (value) =>
  (value || "")
    .toString()
    .trim()
    .toLowerCase();

const byName = (a, b) => a.localeCompare(b, "en", { sensitivity: "base" });

const buildLocationLabel = (place) =>
  `${place.city_name}, ${place.province_code || place.province_slug}, ${place.country_name}`;

const updateStatus = (message, isHidden = false) => {
  dom.statusMessage.textContent = message;
  dom.statusMessage.style.display = isHidden ? "none" : "block";
};

const buildCountryOptions = (entries) => {
  const countries = Array.from(
    new Map(
      entries.map((entry) => [
        entry.place.country_slug,
        entry.place.country_name,
      ])
    )
  ).sort((a, b) => byName(a[1], b[1]));

  dom.countrySelect.innerHTML =
    `<option value="">All countries</option>` +
    countries
      .map(
        ([slug, name]) => `<option value="${slug}">${name}</option>`
      )
      .join("");
};

const buildProvinceOptions = (entries, countrySlug) => {
  const provinces = Array.from(
    new Map(
      entries
        .filter((entry) => entry.place.country_slug === countrySlug)
        .map((entry) => [
          entry.place.province_slug || entry.place.province_code,
          entry.place.province_code ||
            entry.place.province_slug ||
            "Unknown",
        ])
    )
  ).sort((a, b) => byName(a[1], b[1]));

  dom.provinceSelect.innerHTML =
    `<option value="">All provinces/states</option>` +
    provinces
      .map(([slug, label]) => `<option value="${slug}">${label}</option>`)
      .join("");
  dom.provinceSelect.disabled = provinces.length === 0;
};

const buildCityOptions = (entries, countrySlug, provinceSlug) => {
  const cities = entries
    .filter(
      (entry) =>
        entry.place.country_slug === countrySlug &&
        (!provinceSlug ||
          entry.place.province_slug === provinceSlug ||
          entry.place.province_code === provinceSlug)
    )
    .map((entry) => entry.place.city_name)
    .sort(byName);

  dom.citySelect.innerHTML =
    `<option value="">All cities</option>` +
    cities.map((name) => `<option value="${name}">${name}</option>`).join("");
  dom.citySelect.disabled = cities.length === 0;
};

const buildCityList = (entries, countrySlug) => {
  if (!countrySlug) {
    dom.cityListSection.style.display = "none";
    dom.cityList.innerHTML = "";
    dom.cityListCount.textContent = "";
    return;
  }

  const countryEntries = entries.filter(
    (entry) => entry.place.country_slug === countrySlug
  );

  const grouped = countryEntries.reduce((acc, entry) => {
    const key =
      entry.place.province_code ||
      entry.place.province_slug ||
      entry.place.province_name ||
      "Other";
    if (!acc[key]) acc[key] = [];
    acc[key].push({
      name: entry.place.city_name,
      provinceSlug: entry.place.province_slug || entry.place.province_code || "",
      provinceCode: entry.place.province_code || "",
    });
    return acc;
  }, {});

  const groups = Object.entries(grouped)
    .map(([province, cities]) => ({
      province,
      cities: cities
        .filter(
          (city, index, list) =>
            list.findIndex((item) => item.name === city.name) === index
        )
        .sort((a, b) => byName(a.name, b.name)),
    }))
    .sort((a, b) => byName(a.province, b.province));

  dom.cityListTitle.textContent = `Cities`;
  dom.cityListCount.textContent = `(${countryEntries.length})`;
  dom.cityListSection.style.display = "block";

  dom.cityList.innerHTML = groups
    .map(
      (group) => `
        <div class="city-group">
          <h3>${group.province}</h3>
          <ul>
            ${group.cities
              .map(
                (city) =>
                  `<li><button type="button" data-city="${city.name}" data-province="${city.provinceSlug || city.provinceCode}">${city.name}</button></li>`
              )
              .join("")}
          </ul>
        </div>
      `
    )
    .join("");

  dom.cityList.querySelectorAll("button[data-city]").forEach((button) => {
    button.addEventListener("click", () => {
      const city = button.dataset.city;
      const province = button.dataset.province || "";
      dom.provinceSelect.value = province;
      buildCityOptions(state.allEntries, countrySlug, province);
      dom.citySelect.value = city;
      filterEntries();
    });
  });
};

const matchesSearch = (entry, searchTerm) => {
  if (!searchTerm) return true;
  const city = normalize(entry.place.city_name);
  const orgs = entry.organizations
    .map((org) => normalize(org.name))
    .join(" ");
  return city.includes(searchTerm) || orgs.includes(searchTerm);
};

const filterEntries = () => {
  const searchTerm = normalize(dom.searchInput.value);
  const countrySlug = dom.countrySelect.value;
  const provinceSlug = dom.provinceSelect.value;
  const cityName = dom.citySelect.value;

  const hasFilters =
    Boolean(searchTerm) ||
    Boolean(countrySlug) ||
    Boolean(provinceSlug) ||
    Boolean(cityName);

  if (!hasFilters) {
    state.filteredEntries = [];
    renderResults(false);
    updateStatus("Select a country or search to see results.");
    return;
  }

  state.filteredEntries = state.allEntries.filter((entry) => {
    if (countrySlug && entry.place.country_slug !== countrySlug) return false;
    if (
      provinceSlug &&
      entry.place.province_slug !== provinceSlug &&
      entry.place.province_code !== provinceSlug
    ) {
      return false;
    }
    if (cityName && entry.place.city_name !== cityName) return false;
    return matchesSearch(entry, searchTerm);
  });

  renderResults(true);
};

const renderResults = (shouldShowResults = true) => {
  if (!shouldShowResults) {
    dom.results.innerHTML = "";
    return;
  }
  if (state.filteredEntries.length === 0) {
    dom.results.innerHTML =
      `<div class="result-card"><p>No matching locations found.</p></div>`;
    updateStatus("0 locations found.");
    return;
  }

  const cards = state.filteredEntries
    .sort((a, b) => byName(a.place.city_name, b.place.city_name))
    .map((entry) => {
      const orgs = entry.organizations
        .map(
          (org) => `
            <div class="organization">
              <h4>
                <a href="${org.website_url}" target="_blank" rel="noreferrer">
                  ${org.name}
                </a>
              </h4>
              <div class="organization-details">
                ${org.phone ? `<span>Phone: ${org.phone}</span>` : ""}
                ${org.email ? `<span>Email: ${org.email}</span>` : ""}
                ${
                  org.address_text
                    ? `<span>Address: ${org.address_text}</span>`
                    : ""
                }
              </div>
            </div>
          `
        )
        .join("");

      const groups = [
        ...(entry.facebook_groups || []),
        ...(entry.social_groups || []),
      ];

      return `
        <article class="result-card">
          <div class="result-header">
            <h3>${entry.place.city_name}</h3>
            <span class="tag">${buildLocationLabel(entry.place)}</span>
          </div>
          <div>${orgs}</div>
          ${
            groups.length > 0
              ? `
                <div class="groups">
                  <h5>Community groups</h5>
                  <ul>
                    ${groups.map((group) => `<li>${group}</li>`).join("")}
                  </ul>
                </div>
              `
              : ""
          }
        </article>
      `;
    })
    .join("");

  dom.results.innerHTML = cards;
  updateStatus(`${state.filteredEntries.length} locations found.`);
};

const setRepoLink = () => {
  if (!dom.repoLink) return;
  if (state.config.repo_url) {
    dom.repoLink.href = state.config.repo_url;
  } else {
    dom.repoLink.href = "#";
  }
};

const setSupportEmail = () => {
  const email = state.config.support_email || "support@pet2.ai";
  document.querySelectorAll("[data-support-email]").forEach((node) => {
    node.href = `mailto:${email}`;
    if (node.hasAttribute("data-support-email-text")) {
      node.textContent = email;
    }
  });
};

const setActiveCountryTab = (countrySlug) => {
  tabButtons.forEach((button) => {
    const isActive = button.dataset.country === countrySlug;
    button.classList.toggle("active", isActive);
  });
};

const loadData = async () => {
  try {
    const [configResponse, indexResponse] = await Promise.all([
      fetch("./data/config.json"),
      fetch("./data/index.json"),
    ]);
    if (configResponse.ok) {
      state.config = { ...state.config, ...(await configResponse.json()) };
    }
    const indexList = indexResponse.ok ? await indexResponse.json() : [];

    const data = await Promise.all(
      indexList.map(async (path) => {
        const response = await fetch(path);
        if (!response.ok) return null;
        return response.json();
      })
    );

    state.allEntries = data.filter(Boolean);

    if (state.allEntries.length === 0) {
      updateStatus("No data found. Please check data/index.json.");
      return;
    }

    buildCountryOptions(state.allEntries);
    setRepoLink();
    setSupportEmail();
    setActiveCountryTab(dom.countrySelect.value);
    buildCityList(state.allEntries, dom.countrySelect.value);
    renderResults(false);
    updateStatus("Select a country or search to see results.");
  } catch (error) {
    updateStatus("Failed to load data. Please refresh the page.");
    console.error(error);
  }
};

dom.countrySelect.addEventListener("change", () => {
  const countrySlug = dom.countrySelect.value;
  buildProvinceOptions(state.allEntries, countrySlug);
  dom.citySelect.innerHTML = `<option value="">All cities</option>`;
  dom.citySelect.disabled = true;
  setActiveCountryTab(countrySlug);
  buildCityList(state.allEntries, countrySlug);
  filterEntries();
});

dom.provinceSelect.addEventListener("change", () => {
  const countrySlug = dom.countrySelect.value;
  const provinceSlug = dom.provinceSelect.value;
  buildCityOptions(state.allEntries, countrySlug, provinceSlug);
  filterEntries();
});

dom.citySelect.addEventListener("change", filterEntries);
dom.searchInput.addEventListener("input", filterEntries);

dom.clearFilters.addEventListener("click", () => {
  dom.searchInput.value = "";
  dom.countrySelect.value = "";
  dom.provinceSelect.value = "";
  dom.citySelect.value = "";
  dom.provinceSelect.disabled = true;
  dom.citySelect.disabled = true;
  setActiveCountryTab("");
  buildCityList(state.allEntries, "");
  filterEntries();
});

tabButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const countrySlug = button.dataset.country;
    dom.countrySelect.value = countrySlug;
    dom.countrySelect.dispatchEvent(new Event("change"));
  });
});

loadData();
