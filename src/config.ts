export const config = {
    // Main session cookie for profile analytics (Dashboard, Insights)
    // Leave empty to use the app without a logged-in profile session
    INSTAGRAM_SESSION_COOKIE: '',

    // Download-only session cookie - ONLY used in the Download screen
    // This keeps your download account separate from profile analytics
    DOWNLOAD_SESSION_COOKIE: 'sessionid=48787254048%3Ai3tyv0SOw6aBJF%3A4%3AAYhO0o_qfdYr7phF-ckkbJ8rn41nHJ33ouLRZIBZ8Q; ds_user_id=48787254048; csrftoken=HvvKFIIkG1tsL7eeKaaFEJdZhykDXeO0;',

    // OPTIONAL: Browser User-Agent string override
    INSTAGRAM_USER_AGENT: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36',
};
