import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { AnalyticsData, Demographics } from '../types';
import { colors } from '../theme/colors';
import * as FileSystem from 'expo-file-system/legacy';

const getBase64Image = async (uri: string | undefined) => {
    if (!uri || !uri.startsWith('http')) return ''; // Basic validation
    try {
        // Unique filename based on hash or just clean string
        const filename = `img_${Date.now()}_${Math.random().toString(36).substring(7)}.jpg`;
        const fileUri = `${FileSystem.cacheDirectory}${filename}`;

        // Download first with headers to avoid 403/401 from CDN
        // console.log(`Downloading image: ${uri} to ${fileUri}`);
        await FileSystem.downloadAsync(uri, fileUri, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'Accept': 'image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8',
                'Referer': 'https://www.instagram.com/'
            }
        });

        // Read as Base64
        const base64 = await FileSystem.readAsStringAsync(fileUri, { encoding: FileSystem.EncodingType.Base64 });
        return `data:image/jpeg;base64,${base64}`;
    } catch (e: any) {
        console.warn(`Failed to load image for PDF: ${uri}`, e?.message || e);
        // Fallback placeholder directly in HTML if returns empty
        return '';
    }
};

const generateDemographicsHTML = (demographics?: Demographics) => {
    if (!demographics) return '';

    const genderChart = demographics.gender.map(g => `
        <div class="row" style="margin-bottom: 5px;">
            <div style="width: 80px; font-size: 12px;">${g.text}</div>
            <div style="flex: 1; height: 10px; background: #eee; border-radius: 5px; overflow: hidden; margin: 0 10px;">
                <div style="width: ${g.value}%; height: 100%; background: ${g.color};"></div>
            </div>
            <div style="width: 40px; font-size: 12px; text-align: right;">${g.value.toFixed(1)}%</div>
        </div>
    `).join('');

    const ageChart = demographics.age.map(a => `
        <div class="row" style="margin-bottom: 5px;">
            <div style="width: 80px; font-size: 12px;">${a.range}</div>
            <div style="flex: 1; height: 10px; background: #eee; border-radius: 5px; overflow: hidden; margin: 0 10px;">
                <div style="width: ${(a.value / 50) * 100}%; height: 100%; background: #E1306C;"></div>
            </div>
            <div style="width: 40px; font-size: 12px; text-align: right;">${a.value.toFixed(1)}%</div>
        </div>
    `).join('');

    return `
        <h2>Audience Demographics</h2>
        <div class="stats-grid">
            <div class="stat-card" style="text-align: left;">
                <div class="stat-label" style="text-align: center; margin-bottom: 10px;">Gender Distribution</div>
                ${genderChart}
            </div>
            <div class="stat-card" style="text-align: left;">
                <div class="stat-label" style="text-align: center; margin-bottom: 10px;">Age Range</div>
                ${ageChart}
            </div>
        </div>
    `;
};

const generateHTML = (data: AnalyticsData) => {
    const { profile, recentPosts, engagementRate, averageLikes, averageComments, demographics } = data;

    const postItems = recentPosts.slice(0, 5).map(post => {
        // Use placeholder if image is empty
        const imageSrc = post.image || 'https://via.placeholder.com/150';
        return `
        <div class="post-item">
            <img src="${imageSrc}" class="post-image" />
            <div class="post-details">
                <p><strong>Type:</strong> ${post.isVideo ? 'Video/Reel' : 'Image'}</p>
                <p><strong>Likes:</strong> ${post.likes.toLocaleString()}</p>
                <p><strong>Comments:</strong> ${post.comments.toLocaleString()}</p>
                <p><strong>Caption:</strong> ${post.caption ? post.caption.substring(0, 100) + '...' : 'No caption'}</p>
            </div>
        </div>
    `}).join('');

    const demographicsHTML = generateDemographicsHTML(demographics);
    const profileImageSrc = profile.profileImage || 'https://via.placeholder.com/100';

    return `
        <html>
        <head>
            <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, minimum-scale=1.0, user-scalable=no" />
            <style>
                body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; padding: 20px; color: #333; }
                h1 { color: #E1306C; }
                h2 { color: #833AB4; border-bottom: 1px solid #ddd; padding-bottom: 10px; margin-top: 30px; }
                .header { text-align: center; margin-bottom: 40px; }
                .profile-img { width: 100px; height: 100px; border-radius: 50%; margin-bottom: 10px; }
                .stats-grid { display: flex; flex-wrap: wrap; gap: 20px; margin-bottom: 30px; }
                .stat-card { flex: 1; min-width: 120px; background: #f8f8f8; padding: 15px; border-radius: 8px; text-align: center; }
                .stat-value { font-size: 24px; font-weight: bold; color: #333; }
                .stat-label { font-size: 12px; color: #666; text-transform: uppercase; margin-top: 5px; }
                .post-item { display: flex; margin-bottom: 20px; border: 1px solid #eee; padding: 10px; border-radius: 8px; }
                .post-image { width: 80px; height: 80px; object-fit: cover; border-radius: 4px; margin-right: 15px; }
                .post-details { flex: 1; }
                .post-details p { margin: 4px 0; font-size: 14px; }
                .row { display: flex; align-items: center; }
                .footer { margin-top: 50px; text-align: center; font-size: 12px; color: #999; }
            </style>
        </head>
        <body>
            <div class="header">
                <img src="${profileImageSrc}" class="profile-img" />
                <h1>${profile.fullName || profile.username}</h1>
                <p>@${profile.username} | ${profile.bio || ''}</p>
            </div>

            <h2>Overview</h2>
            <div class="stats-grid">
                <div class="stat-card">
                    <div class="stat-value">${profile.followers.toLocaleString()}</div>
                    <div class="stat-label">Followers</div>
                </div>
                <div class="stat-card">
                    <div class="stat-value">${profile.following.toLocaleString()}</div>
                    <div class="stat-label">Following</div>
                </div>
                <div class="stat-card">
                    <div class="stat-value">${profile.posts.toLocaleString()}</div>
                    <div class="stat-label">Posts</div>
                </div>
                <div class="stat-card">
                    <div class="stat-value">${engagementRate > 1 ? engagementRate.toFixed(2) : (engagementRate * 100).toFixed(2)}%</div>
                    <div class="stat-label">Engagement Rate</div>
                </div>
            </div>

            ${demographicsHTML}

            <h2>Performance Stats</h2>
            <div class="stats-grid">
                <div class="stat-card">
                    <div class="stat-value">${Math.round(averageLikes).toLocaleString()}</div>
                    <div class="stat-label">Avg Likes</div>
                </div>
                <div class="stat-card">
                    <div class="stat-value">${Math.round(averageComments).toLocaleString()}</div>
                    <div class="stat-label">Avg Comments</div>
                </div>
            </div>

            <h2>Recent Top Posts</h2>
            ${postItems}

            <div class="footer">
                <p>Generated by Instagram Analyzer App</p>
                <p>${new Date().toLocaleString()}</p>
            </div>
        </body>
        </html>
    `;
};

export const generatePDFUri = async (data: AnalyticsData) => {
    try {
        console.log('Generating PDF...');
        // Pre-process images to Base64 to ensure they render in PDF
        const profileImageBase64 = await getBase64Image(data.profile.profileImage);

        const postsWithBase64 = await Promise.all(
            data.recentPosts.map(async (post) => ({
                ...post,
                image: await getBase64Image(post.image)
            }))
        );

        // Create a copy of data with base64 images
        const dataForPdf = {
            ...data,
            profile: {
                ...data.profile,
                profileImage: profileImageBase64 || data.profile.profileImage
            },
            recentPosts: postsWithBase64
        };

        const html = generateHTML(dataForPdf);
        const { uri } = await Print.printToFileAsync({ html });
        console.log('PDF generated at:', uri);
        return uri;
    } catch (error) {
        console.error('Failed to generate PDF:', error);
        throw error;
    }
};

export const exportToPDF = async (data: AnalyticsData) => {
    try {
        const uri = await generatePDFUri(data);
        await Sharing.shareAsync(uri, { UTI: '.pdf', mimeType: 'application/pdf' });
    } catch (error) {
        console.error('Failed to export PDF:', error);
        throw error;
    }
};
