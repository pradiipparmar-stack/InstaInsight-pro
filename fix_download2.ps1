$filePath = "c:\Users\User\.gemini\antigravity\scratch\InstagramAnalyzerExpo\src\services\instagramService.ts"
$content = [System.IO.File]::ReadAllText($filePath, [System.Text.Encoding]::UTF8)

# Find and replace just the post-fetching block inside fetchMediaByUrl
# The block starts after "// Regular Post/Reel/TV - extract shortcode" comment
# and goes to the end of the try block

$oldBlock = @'
            // Regular Post/Reel/TV - extract shortcode

            const match = cleanUrl.match(/\/(p|reel|tv)\/([A-Za-z0-9_-]+)/);

            if (!match || !match[2]) {

                throw new Error('Invalid Instagram URL. Please use a link to a Post, Reel, IGTV, or Story.');

            }

            const shortcode = match[2];

            const mediaId = InstagramService.shortcodeToMediaId(shortcode);

            console.log(`Fetching media ID: ${mediaId} (shortcode: ${shortcode})`);



            const headers: any = {

                'User-Agent': config.INSTAGRAM_USER_AGENT || 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',

                'X-IG-App-ID': '936619743392459',

                'X-ASBD-ID': '129477',

                'Accept': '*/*',

                'Accept-Language': 'en-US,en;q=0.9',

                'Referer': 'https://www.instagram.com/',

            };

            if (cookies) headers['Cookie'] = cookies;



            // Use the reliable mobile API endpoint (same as profile fetch)

            const apiUrl = `https://www.instagram.com/api/v1/media/${mediaId}/info/`;

            console.log('Fetching:', apiUrl);

            const response = await fetch(apiUrl, { headers });

            console.log('Response status:', response.status);



            if (response.ok) {

                const json = await response.json();

                const item = json.items?.[0];

                if (item) return this.parseMediaItem(item, shortcode);

            }



            if (response.status === 401 || response.status === 403) {

                throw new Error('Login required. Please add your Instagram session cookie in Settings.');

            }

            if (response.status === 404) {

                throw new Error('Post not found. It may have been deleted or the account is private.');

            }

            throw new Error(`Failed to fetch media (${response.status}). The post may be private or require login.`);
'@

$newBlock = @'
            // Regular Post/Reel/TV - extract shortcode
            const match = cleanUrl.match(/\/(p|reel|tv)\/([A-Za-z0-9_-]+)/);
            if (!match || !match[2]) {
                throw new Error('Invalid Instagram URL. Please use a link to a Post, Reel, IGTV, or Story.');
            }
            const shortcode = match[2];
            const mediaId = InstagramService.shortcodeToMediaId(shortcode);
            console.log(`Fetching media for shortcode: ${shortcode}, mediaId: ${mediaId}`);

            const headers: any = {
                'User-Agent': config.INSTAGRAM_USER_AGENT || 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'X-IG-App-ID': '936619743392459',
                'X-ASBD-ID': '129477',
                'Accept': '*/*',
                'Accept-Language': 'en-US,en;q=0.9',
                'Referer': 'https://www.instagram.com/',
            };
            if (cookies) headers['Cookie'] = cookies;

            // Strategy 1: Authenticated mobile API (best quality, requires cookies)
            if (cookies) {
                const apiUrl = `https://www.instagram.com/api/v1/media/${mediaId}/info/`;
                console.log('Strategy 1 - Mobile API:', apiUrl);
                const resp1 = await fetch(apiUrl, { headers });
                console.log('Strategy 1 status:', resp1.status);
                if (resp1.ok) {
                    const json = await resp1.json();
                    const item = json.items?.[0];
                    if (item) return this.parseMediaItem(item, shortcode);
                }
            }

            // Strategy 2: Old __a=1 endpoint with X-IG-App-ID (sometimes works for public posts)
            const type = match[1];
            const apiPath = type === 'tv' ? 'tv' : (type === 'reel' ? 'reel' : 'p');
            const legacyUrl = `https://www.instagram.com/${apiPath}/${shortcode}/?__a=1&__d=dis`;
            console.log('Strategy 2 - Legacy API:', legacyUrl);
            const resp2 = await fetch(legacyUrl, { headers });
            console.log('Strategy 2 status:', resp2.status);
            if (resp2.ok) {
                const text2 = await resp2.text();
                if (!text2.trim().startsWith('<')) {
                    try {
                        const json2 = JSON.parse(text2);
                        const item2 = json2.graphql?.shortcode_media || json2.items?.[0];
                        if (item2) return this.parseMediaItem(item2, shortcode);
                    } catch (e) { /* fall through */ }
                }
            }

            // Strategy 3: Scrape the embed page HTML (works for public reels without login)
            const embedUrl = `https://www.instagram.com/${apiPath}/${shortcode}/embed/captioned/`;
            console.log('Strategy 3 - Embed scrape:', embedUrl);
            const embedHeaders = {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'Accept': 'text/html,application/xhtml+xml',
                'Accept-Language': 'en-US,en;q=0.9',
            };
            const resp3 = await fetch(embedUrl, { headers: embedHeaders });
            console.log('Strategy 3 status:', resp3.status);
            if (resp3.ok) {
                const html = await resp3.text();
                const result = InstagramService.parseEmbedHtml(html, shortcode, type);
                if (result) return result;
            }

            // All strategies failed
            if (!cookies) {
                throw new Error('Could not fetch this post. Try adding a session cookie in Settings for better access.');
            }
            throw new Error('Post not found or is private. Check if the link is correct and the account is public.');
'@

$newContent = $content.Replace($oldBlock, $newBlock)

if ($newContent -eq $content) {
    Write-Host "ERROR: Old block not found in file! No changes made."
    exit 1
}

[System.IO.File]::WriteAllText($filePath, $newContent, [System.Text.Encoding]::UTF8)
Write-Host "SUCCESS: fetchMediaByUrl updated with multi-strategy fallback."
