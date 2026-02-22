$filePath = "c:\Users\User\.gemini\antigravity\scratch\InstagramAnalyzerExpo\src\services\instagramService.ts"
$content = [System.IO.File]::ReadAllText($filePath, [System.Text.Encoding]::UTF8)

# The current bad regex block (property first)
$oldParseBody = '        try {
            // Extract from og: meta tags (most reliable for public posts)
            const videoContMatch = html.match(/property="og:video:secure_url"\s+content="([^"]+)"/);
            const videoMatch = html.match(/property="og:video"\s+content="([^"]+)"/);
            const imageMatch = html.match(/property="og:image"\s+content="([^"]+)"/);
            const titleMatch = html.match(/property="og:title"\s+content="([^"]+)"/);
            const descMatch = html.match(/property="og:description"\s+content="([^"]+)"/);

            const mediaUrl = videoContMatch?.[1] || videoMatch?.[1] || imageMatch?.[1];
            if (!mediaUrl) {
                console.log(''parseEmbedHtml: no media URL found in embed HTML'');
                return null;
            }

            const isVideo = !!(videoContMatch || videoMatch) || type === ''reel'' || type === ''tv'';
            const rawTitle = titleMatch?.[1] || '''';
            const usernameMatch = rawTitle.match(/@([\w.]+)/);
            const username = usernameMatch?.[1] || ''instagram'';

            console.log(''parseEmbedHtml success - type:'', isVideo ? ''video'' : ''image'', ''url:'', mediaUrl.substring(0, 60));

            return {
                id: shortcode,
                type: isVideo ? ''video'' : ''image'',
                url: mediaUrl,
                caption: descMatch?.[1] || '''',
                likes: 0,
                comments: 0,
                timestamp: Math.floor(Date.now() / 1000),
                owner: { username, profilePic: '''' },
                children: undefined,
                shortcode
            };
        } catch (e) {
            console.error(''parseEmbedHtml error:'', e);
            return null;
        }'

Write-Host "Searching for old parse body..."
$found = $content.Contains('parseEmbedHtml: no media URL found in embed HTML')
Write-Host "Found marker: $found"

# Just do a targeted replacement of just the bad regex lines
# Replace individual old patterns with new bidirectional ones
$c = $content
$c = $c.Replace(
    'const videoContMatch = html.match(/property="og:video:secure_url"\s+content="([^"]+)"/);' + "`r`r`n" +
    '            const videoMatch = html.match(/property="og:video"\s+content="([^"]+)"/);' + "`r`r`n" +
    '            const imageMatch = html.match(/property="og:image"\s+content="([^"]+)"/);' + "`r`r`n" +
    '            const titleMatch = html.match(/property="og:title"\s+content="([^"]+)"/);' + "`r`r`n" +
    '            const descMatch = html.match(/property="og:description"\s+content="([^"]+)"/);' + "`r`r`n" +
    "`r`r`n" +
    '            const mediaUrl = videoContMatch?.[1] || videoMatch?.[1] || imageMatch?.[1];',
    '// Helper: match meta tags in either attribute order (Instagram puts content before property)' + "`r`n" +
    '            const getMeta = (prop: string): string | null => {' + "`r`n" +
    '                // content first: <meta content="url" property="og:video">' + "`r`n" +
    '                const m1 = html.match(new RegExp(`<meta[^>]+content="([^"]+)"[^>]+property="${prop}"`, ''s''));' + "`r`n" +
    '                if (m1) return m1[1];' + "`r`n" +
    '                // property first: <meta property="og:video" content="url">' + "`r`n" +
    '                const m2 = html.match(new RegExp(`<meta[^>]+property="${prop}"[^>]+content="([^"]+)"`, ''s''));' + "`r`n" +
    '                return m2 ? m2[1] : null;' + "`r`n" +
    '            };' + "`r`n" +
    '            const secureVideoUrl = getMeta(''og:video:secure_url'');' + "`r`n" +
    '            const videoUrl = getMeta(''og:video'');' + "`r`n" +
    '            // Also check <video src="..."> directly in embed HTML' + "`r`n" +
    '            const videoTagMatch = html.match(/<video[^>]+\bsrc=[''"]([^''"]+)[''"]/) || html.match(/data-video-url=[''"]([^''"]+)[''"]/);' + "`r`n" +
    '            const imageUrl = getMeta(''og:image'');' + "`r`n" +
    '            const titleStr = getMeta(''og:title'') || '''';' + "`r`n" +
    '            const descStr = getMeta(''og:description'') || '''';' + "`r`n" +
    "`r`n" +
    '            const mediaUrl = secureVideoUrl || videoUrl || videoTagMatch?.[1] || imageUrl;'
)

if ($c -eq $content) {
    Write-Host "WARNING: string replacement did not match. Trying line-based approach..."
    
    # Line-based fallback: find and replace the lines
    $lines = $content -split "(?<=\r\n|\n)"
    Write-Host "Total lines: $($lines.Length)"
    
    # Just write a diagnostic - show the actual lines around the problem
    $idx = 0
    foreach ($line in ($content -split '\n')) {
        $idx++
        if ($line -match 'og:video:secure_url') {
            Write-Host "Found og:video:secure_url at line: $idx"
            Write-Host "Line: $line"
        }
    }
}
else {
    Write-Host "Replacement succeeded!"
    [System.IO.File]::WriteAllText($filePath, $c, [System.Text.Encoding]::UTF8)
}
