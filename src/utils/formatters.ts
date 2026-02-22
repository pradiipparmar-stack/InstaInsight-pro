export const formatNumber = (num: number): string => {
    if (num >= 1000000) {
        return (num / 1000000).toFixed(1) + 'M';
    } else if (num >= 1000) {
        return (num / 1000).toFixed(1) + 'K';
    }
    return num.toString();
};

export const formatPercentage = (value: number): string => {
    return `${value >= 0 ? '+' : ''}${value.toFixed(1)}%`;
};

export const formatEngagementRate = (rate: number): string => {
    return `${rate.toFixed(2)}%`;
};

export const formatDate = (date: Date): string => {
    const options: Intl.DateTimeFormatOptions = {
        month: 'short',
        day: 'numeric'
    };
    return date.toLocaleDateString('en-US', options);
};

export const calculateGrowth = (current: number, previous: number): number => {
    if (previous === 0) return 0;
    return ((current - previous) / previous) * 100;
};

export const calculateEngagementRate = (
    likes: number,
    comments: number,
    followers: number
): number => {
    if (followers === 0) return 0;
    return ((likes + comments) / followers) * 100;
};

/**
 * Format unix timestamp to relative time (e.g. "2h ago", "3d ago")
 * or date if older than 7 days
 */
export const formatTimestamp = (timestamp: number): string => {
    if (!timestamp) return '';

    // Check if timestamp is in seconds (Instagram API usually returns seconds)
    const isSeconds = timestamp < 10000000000;
    const date = new Date(timestamp * (isSeconds ? 1000 : 1));
    const now = new Date();
    const diff = now.getTime() - date.getTime();

    // Minutes
    const minutes = Math.floor(diff / 60000);
    if (minutes < 60) return `${Math.max(1, minutes)}m ago`;

    // Hours
    const hours = Math.floor(diff / 3600000);
    if (hours < 24) return `${hours}h ago`;

    // Days
    const days = Math.floor(diff / 86400000);
    if (days < 7) return `${days}d ago`;

    // Date
    return formatDate(date);
};
