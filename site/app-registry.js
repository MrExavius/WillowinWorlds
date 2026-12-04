/* WillowinWorlds centralized product registry for legal, privacy, support, changelog, beta and license pages. */
(() => {
  const scriptBaseUrl = document.currentScript?.src || document.baseURI;
  const assetUrl = path => new URL(path, scriptBaseUrl).href;

  const STUDIO = Object.freeze({
    name: "WillowinWorlds",
    website: "https://willowinworlds.com",
    contactEmail: "willowinworlds@gmail.com",
    effectiveLabel: "December 3, 2026"
  });

  function labEntry(id, aliases, name, shortName, tagline, status) {
    const slug = aliases[aliases.length - 1] || id;
    return Object.freeze({
      id,
      aliases: Object.freeze(aliases),
      tier: "lab",
      name,
      shortName,
      tagline,
      packageName: "Lab prototype · unreleased",
      status,
      statusTone: "lab",
      platforms: "Mobile target (unreleased)",
      icon: assetUrl(`assets/upcoming/${slug}/icon-192.webp`),
      pageUrl: `games/${slug}.html`,
      accent: "cyan",
      features: Object.freeze({
        accounts: "None (unreleased prototype)",
        cloudSave: "None",
        advertising: "None",
        iap: "None",
        accountDeletion: "Not needed until public accounts exist"
      }),
      privacySummary: "Unreleased lab prototype with no public build, accounts, ads or purchases.",
      deletionSummary: "This lab prototype has no public player accounts or stored gameplay data.",
      betaSummary: "Internal studio prototype — not open for public beta testing yet."
    });
  }

  const APPS = Object.freeze([
    Object.freeze({
      id: "all",
      aliases: Object.freeze(["all", "studio", "website", "willowinworlds"]),
      tier: "studio",
      name: "All WillowinWorlds Games & Website",
      shortName: "All games",
      tagline: "Covers willowinworlds.com and every current or upcoming WillowinWorlds game.",
      packageName: "willowinworlds.com",
      status: "Studio overview",
      statusTone: "live",
      platforms: "Web, Android (planned), iOS (planned)",
      icon: assetUrl("assets/responsive/willowinworld-logo-256.webp"),
      iconLight: assetUrl("assets/responsive/willowinworld-logo-day-256.webp"),
      pageUrl: "./",
      accent: "cyan",
      features: Object.freeze({
        accounts: "Per game (Google Sign-In / Google Play Games on mobile where enabled)",
        cloudSave: "Per game (on planned mobile builds where listed)",
        advertising: "None on willowinworlds.com; Google AdMob with Google UMP on ad-supported mobile builds",
        iap: "Optional store purchases on mobile builds where listed",
        accountDeletion: "Available for every game that uses accounts or cloud saves"
      }),
      privacySummary: "The public website runs without analytics, tracking cookies or accounts. Mobile games only use platform services such as Google Play Games, Google Play Billing, Google AdMob and Google UMP where listed for that game.",
      deletionSummary: "Pick a game above to check whether it uses accounts or cloud saves and draft a deletion request.",
      betaSummary: "Nature Seed Android closed test is planned next; tester interest is open for Candy Shop, Paint Blasters and Ball is God?!"
    }),
    Object.freeze({
      id: "natureseed",
      aliases: Object.freeze(["natureseed", "nature-seed", "nature_seed"]),
      tier: "flagship",
      name: "Nature Seed",
      shortName: "Nature Seed",
      tagline: "Draw-to-solve physics puzzle with 100 watercolor forest restoration levels.",
      packageName: "com.willowinworlds.natureseed",
      status: "Live on Web · Android planned",
      statusTone: "live",
      platforms: "Web (itch.io, Game Jolt, indiexpo) · Android (Google Play, planned) · iOS (planned)",
      icon: assetUrl("assets/responsive/nature-seed-icon-192.webp"),
      pageUrl: "games/nature-seed.html",
      accent: "nature",
      features: Object.freeze({
        accounts: "None now · Google Play Games sign-in planned for a later update",
        cloudSave: "None now · progress stays on the device · Google Play Games cloud save planned for a later update",
        advertising: "Web: none · Android: Google AdMob, non-personalized ads only, child-directed for every user; advertising ID not used",
        iap: "Web: free, no purchases · Android: one optional \"remove ads\" purchase via Google Play Billing; unlock stored on the device",
        accountDeletion: "Not needed: no account or cloud save. Clear the app's data or uninstall the app to delete progress"
      }),
      privacySummary: "The free web release saves your level progress locally in your browser with no ads, accounts or purchases. The Android build has no account, sign-in or cloud save; progress and settings stay on the device. It shows Google AdMob ads, non-personalized only and child-directed for every user, with a Google UMP consent request. It does not use or transmit the advertising ID. One optional \"remove ads\" purchase goes through Google Play Billing. Google Play Games sign-in and cloud save are planned for a later update.",
      deletionSummary: "Nature Seed has no account or cloud save. Clear the app's data or uninstall the app to delete your progress. To reset or delete your advertising ID, use Android Settings → Google → Ads; Nature Seed does not use it. Privacy questions: willowinworlds@gmail.com.",
      betaSummary: "Android Google Play closed test is planned next; the free 100-level web version is already playable now."
    }),
    Object.freeze({
      id: "candyshop",
      aliases: Object.freeze(["candyshop", "candy-shop", "candy_shop"]),
      tier: "flagship",
      name: "Candy Shop",
      shortName: "Candy Shop",
      tagline: "Cozy candy merge physics puzzle with a 13-stage chain and 10 container rulesets.",
      packageName: "com.willowinworlds.candyshop (planned)",
      status: "In development · Playable build",
      statusTone: "dev",
      platforms: "Android (planned) · iOS (planned)",
      icon: assetUrl("assets/responsive/candy-shop-icon-192.webp"),
      pageUrl: "games/candy-shop.html",
      accent: "candy",
      features: Object.freeze({
        accounts: "Not published yet; sign-in details will be confirmed before launch",
        cloudSave: "Local score tables in the current build; cloud sync planned for launch",
        advertising: "Not published yet; if ads appear at launch, Google UMP consent will be included",
        iap: "Not published yet; any optional purchases will use official store billing",
        accountDeletion: "Will be live before any account-enabled public build ships"
      }),
      privacySummary: "Candy Shop is in active development and has no public store release yet. Final SDK, ad, cloud-save and purchase details will be posted here before launch.",
      deletionSummary: "Candy Shop does not have public player accounts yet. If you joined an early test or emailed us about Candy Shop, use the Privacy Center to ask us to remove your emails.",
      betaSummary: "Candy Shop is in active development; our early mobile tester interest list is open."
    }),
    Object.freeze({
      id: "paintblasters",
      aliases: Object.freeze(["paintblasters", "paint-blasters", "paint_blasters"]),
      tier: "flagship",
      name: "Paint Blasters",
      shortName: "Paint Blasters",
      tagline: "Color-mixing physics arcade with 35 projectile recipes and chain-reaction towers.",
      packageName: "com.willowinworlds.paintblasters (planned)",
      status: "In development · Production prototype",
      statusTone: "dev",
      platforms: "Android (planned) · iOS (planned)",
      icon: assetUrl("assets/responsive/paint-blasters-icon-192.webp"),
      pageUrl: "games/paint-blasters.html",
      accent: "paint",
      features: Object.freeze({
        accounts: "Not published yet; no public player accounts exist",
        cloudSave: "Planned for review before launch",
        advertising: "Not published yet; any future mobile ads will use Google UMP consent",
        iap: "Not published yet",
        accountDeletion: "Will be live before any account-enabled build ships"
      }),
      privacySummary: "Paint Blasters is currently a production prototype without a public store build. Full game-specific disclosures will be posted here before public testing or launch.",
      deletionSummary: "No public Paint Blasters accounts exist yet. Use the Privacy Center if you want us to delete email messages or beta interest notes.",
      betaSummary: "Paint Blasters is in active development; our early mobile tester interest list is open."
    }),
    Object.freeze({
      id: "ballisgod",
      aliases: Object.freeze(["ballisgod", "ball-is-god", "ball_is_god"]),
      tier: "flagship",
      name: "Ball is God?!",
      shortName: "Ball is God?!",
      tagline: "Story-driven hardcore vertical-descent mobile arcade across 10 mythic locations.",
      packageName: "com.willowinworlds.ballisgod (planned)",
      status: "In development · Active production",
      statusTone: "dev",
      platforms: "Android (planned) · iOS (planned)",
      icon: assetUrl("assets/responsive/ball-is-god-icon-192.webp"),
      pageUrl: "games/ball-is-god.html",
      accent: "ball",
      features: Object.freeze({
        accounts: "Not published yet; no public player accounts exist",
        cloudSave: "Planned for review before launch",
        advertising: "Not published yet",
        iap: "Not published yet",
        accountDeletion: "Will be live before any account-enabled build ships"
      }),
      privacySummary: "Ball is God?! is in active production and has no public store build yet. Final data, cloud-save and monetization details will appear here before launch.",
      deletionSummary: "No public Ball is God?! accounts exist yet. Use the Privacy Center to ask us to delete any beta or support emails.",
      betaSummary: "Ball is God?! is in active production; our early mobile tester interest list is open."
    }),
    labEntry("blastblast", ["blastblast"], "BlastBlast!", "BlastBlast!", "One-button physics runner prototype in the WillowinWorlds lab.", "Lab · Vertical slice"),
    labEntry("vacuumshot", ["vacuumshot", "vacuum_shot", "vacuum-shot"], "Vacuum Shot", "Vacuum Shot", "Endless recoil-flight arcade prototype in the WillowinWorlds lab.", "Lab · Vertical slice"),
    labEntry("burgerstack", ["burgerstack", "burger_stack", "burger-stack"], "Burger Stack", "Burger Stack", "Arcade stacking game prototype in the WillowinWorlds lab.", "Lab · Prototype"),
    labEntry("sandwichstack", ["sandwichstack", "sandwich_stack", "sandwich-stack"], "Sandwich Stack", "Sandwich Stack", "Arcade stacking game prototype in the WillowinWorlds lab.", "Lab · Prototype"),
    labEntry("scootermechanicsimulator", ["scootermechanicsimulator", "scooter_mechanic_simulator", "scooter-mechanic-simulator"], "Scooter Mechanic Simulator", "Scooter Mechanic", "Repair shop simulator prototype in the WillowinWorlds lab.", "Lab · Prototype"),
    labEntry("alienflying", ["alienflying", "alien_flying", "alien-flying"], "Alien Flying", "Alien Flying", "Endless tunnel flyer prototype in the WillowinWorlds lab.", "Lab · Early prototype"),
    labEntry("lyamur", ["lyamur"], "Lyamur", "Lyamur", "Marble shooter prototype in the WillowinWorlds lab.", "Lab · Early prototype"),
    labEntry("stacktower", ["stacktower", "stack_tower", "stack-tower"], "Stack Tower", "Stack Tower", "One-tap tower stacker prototype in the WillowinWorlds lab.", "Lab · Early prototype")
  ]);

  function normalize(value) {
    return String(value || "").trim().toLowerCase().replace(/[^a-z0-9_-]/g, "");
  }

  function resolveApp(rawId) {
    const key = normalize(rawId);
    if (!key) return APPS[0];
    return APPS.find(app => app.id === key || app.aliases.includes(key)) || APPS[0];
  }

  window.WillowAppRegistry = Object.freeze({
    studio: STUDIO,
    apps: APPS,
    flagshipApps: Object.freeze(APPS.filter(app => app.tier === "flagship")),
    labApps: Object.freeze(APPS.filter(app => app.tier === "lab")),
    resolveApp
  });
})();
