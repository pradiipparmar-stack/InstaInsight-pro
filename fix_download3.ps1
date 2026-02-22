$filePath = "c:\Users\User\.gemini\antigravity\scratch\InstagramAnalyzerExpo\src\services\instagramService.ts"
$lines = [System.IO.File]::ReadAllLines($filePath)

# Find parseMediaItem closing line (the } that ends the method, before the /** comment)
# We know it's around line 1016 (1-indexed = index 1015)
# Let's find the exact line that has only "    }" followed by an empty line and then "    /**"
$insertAfterIdx = -1
for ($i = 1010; $i -lt 1025; $i++) {
    if ($lines[$i].Trim() -eq '}' -and $i -gt 0) {
        # Check if next non-empty line starts a new comment or method
        $next = $i + 1
        while ($next -lt $lines.Length -and $lines[$next].Trim() -eq '') { $next++ }
        if ($lines[$next] -match '^\s*/\*\*' -or $lines[$next] -match '^\s*static' -or $lines[$next] -match '^\s*private') {
            $insertAfterIdx = $i
            break
        }
    }
}

Write-Host "Will insert parseEmbedHtml after line index: $insertAfterIdx (line $($insertAfterIdx + 1))"

$newMethod = @'

    /**
     * Extract media data from Instagram public embed page HTML (Strategy 3 - no login needed)
     */
    private static parseEmbedHtml(html: string, shortcode: string, type: string): any | null {
        try {
            // Extract from og: meta tags (most reliable for public posts)
            const videoContMatch = html.match(/property="og:video:secure_url"\s+content="([^"]+)"/);
            const videoMatch = html.match(/property="og:video"\s+content="([^"]+)"/);
            const imageMatch = html.match(/property="og:image"\s+content="([^"]+)"/);
            const titleMatch = html.match(/property="og:title"\s+content="([^"]+)"/);
            const descMatch = html.match(/property="og:description"\s+content="([^"]+)"/);

            const mediaUrl = videoContMatch?.[1] || videoMatch?.[1] || imageMatch?.[1];
            if (!mediaUrl) {
                console.log('parseEmbedHtml: no media URL found in embed HTML');
                return null;
            }

            const isVideo = !!(videoContMatch || videoMatch) || type === 'reel' || type === 'tv';
            const rawTitle = titleMatch?.[1] || '';
            const usernameMatch = rawTitle.match(/@([\w.]+)/);
            const username = usernameMatch?.[1] || 'instagram';

            console.log('parseEmbedHtml success - type:', isVideo ? 'video' : 'image', 'url:', mediaUrl.substring(0, 60));

            return {
                id: shortcode,
                type: isVideo ? 'video' : 'image',
                url: mediaUrl,
                caption: descMatch?.[1] || '',
                likes: 0,
                comments: 0,
                timestamp: Math.floor(Date.now() / 1000),
                owner: { username, profilePic: '' },
                children: undefined,
                shortcode
            };
        } catch (e) {
            console.error('parseEmbedHtml error:', e);
            return null;
        }
    }
'@

$before = $lines[0..$insertAfterIdx]
$after = $lines[($insertAfterIdx + 1)..($lines.Length - 1)]
$newLines = $before + $newMethod.Split("`n") + $after

[System.IO.File]::WriteAllLines($filePath, $newLines, [System.Text.Encoding]::UTF8)
Write-Host "Done. Total lines: $($newLines.Length)"
