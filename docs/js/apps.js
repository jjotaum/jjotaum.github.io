const container = document.getElementById("app-list");
const storeCountry = "us";

function escapeHtml(value = "") {
  const element = document.createElement("div");
  element.textContent = value;
  return element.innerHTML;
}

function completeSummary(value = "") {
  const text = value.trim().replace(/\s+/g, " ");
  const firstSentence = text.match(/^.*?[.!?](?:\s|$)/);
  return (firstSentence ? firstSentence[0] : text).trim();
}

function sortByRating(apps) {
  return [...apps].sort((left, right) => {
    const leftRating = Number(left.averageUserRating);
    const rightRating = Number(right.averageUserRating);
    const leftHasRating = Number.isFinite(leftRating);
    const rightHasRating = Number.isFinite(rightRating);

    if (leftHasRating !== rightHasRating) return rightHasRating - leftHasRating;
    if (leftHasRating && leftRating !== rightRating) {
      return rightRating - leftRating;
    }

    return (
      Number(right.userRatingCount || 0) - Number(left.userRatingCount || 0)
    );
  });
}

function isMacOnly(app) {
  return (
    Array.isArray(app.platforms) &&
    app.platforms.length === 1 &&
    app.platforms[0] === "macOS"
  );
}

function lookupPlatformsForApp(app, fallbackPlatforms) {
  const kind = (app.kind || "").toLowerCase();
  if (kind.includes("mac") || kind === "desktop-software") {
    return ["macOS"];
  }
  if (kind === "ipad-software") return ["iPadOS"];
  if (kind === "software") return ["iOS", "iPadOS"];
  return fallbackPlatforms;
}

async function requestLookup(id, entity = "software") {
  const url = new URL("https://itunes.apple.com/lookup");
  url.searchParams.set("id", id);
  url.searchParams.set("country", storeCountry);
  url.searchParams.set("entity", entity);
  url.searchParams.set("limit", "200");

  const response = await fetch(url);
  if (!response.ok) throw new Error(`Could not load lookup ${id}`);

  const data = await response.json();
  return data.results ?? [];
}

async function lookupDeveloperApps(config) {
  const overrides = config.apps ?? [];
  const seedId = config.developerSeedId || overrides[0]?.id;
  if (!seedId) return overrides;

  const seed = (await requestLookup(seedId))[0];
  if (!seed?.artistId) return overrides;

  const entityPlatforms = {
    software: ["iOS", "iPadOS"],
    macSoftware: ["macOS"],
    desktopSoftware: ["macOS"],
  };
  const results = await Promise.all(
    Object.entries(entityPlatforms).map(([entity, platforms]) =>
      requestLookup(seed.artistId, entity)
        .then((apps) =>
          apps.map((app) => ({
            ...app,
            lookupPlatforms: lookupPlatformsForApp(app, platforms),
          })),
        )
        .catch(() => []),
    ),
  );
  const storeAppsById = new Map();
  for (const app of results.flat().filter((item) => item.wrapperType === "software")) {
    const existing = storeAppsById.get(app.trackId);
    if (existing) {
      existing.lookupPlatforms = [
        ...new Set([...existing.lookupPlatforms, ...app.lookupPlatforms]),
      ];
    } else {
      storeAppsById.set(app.trackId, app);
    }
  }
  const storeApps = [...storeAppsById.values()];

  if (!storeApps.length) return overrides;

  const overridesById = new Map(overrides.map((app) => [String(app.id), app]));
  return storeApps.map((storeApp) => {
    const override = overridesById.get(String(storeApp.trackId)) ?? {};
    const { lookupPlatforms, ...app } = storeApp;
    return {
      ...override,
      ...app,
      category: storeApp.primaryGenreName || override.category,
      platforms: lookupPlatforms.length ? lookupPlatforms : override.platforms,
      id: String(storeApp.trackId),
    };
  });
}

fetch("apps/apps.json")
  .then((response) => {
    if (!response.ok) throw new Error("Could not load app list");
    return response.json();
  })
  .then((config) => lookupDeveloperApps(config))
  .then((apps) => {
    const orderedApps = sortByRating(apps);
    if (!orderedApps.length) {
      container.innerHTML = "<p>No published apps found.</p>";
      return;
    }

    container.innerHTML = orderedApps
      .map((app) => {
        const title = app.trackName || app.title;
        const category = app.category;
        const description = completeSummary(
          app.description || app.trackCensoredName,
        );
        const image = app.artworkUrl512 || app.artworkUrl100;
        const link = app.trackViewUrl || app.link;
        const imageClass = isMacOnly(app) ? " app-image-macos" : "";
        const imageMarkup = image
          ? `<img src="${escapeHtml(image)}" alt="${escapeHtml(title)}" />`
          : `<span class="app-image-placeholder" aria-hidden="true">${escapeHtml(title.charAt(0).toUpperCase())}</span>`;
        return `
          <a class="app-card" href="${escapeHtml(link)}" target="_blank" rel="noopener noreferrer">
            <div class="app-image${imageClass}">${imageMarkup}</div>
            <div class="app-content">
              <h2>
                ${escapeHtml(title)}
                ${category ? `<span class="app-chip">${escapeHtml(category)}</span>` : ""}
              </h2>
              <p>${escapeHtml(description)}</p>
            </div>
          </a>
        `;
      })
      .join("");
  })
  .catch(() => {
    container.innerHTML = "<p>App information is temporarily unavailable.</p>";
  });
