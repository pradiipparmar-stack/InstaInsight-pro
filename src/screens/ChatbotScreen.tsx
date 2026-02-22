import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, FlatList, KeyboardAvoidingView, Platform, ActivityIndicator, Animated } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { DoodleBackground } from '../components/DoodleBackground';
import { useAppContext } from '../context/AppContext';
import { Header } from '../components/Header';

import { colors } from '../theme/colors';
import { InstagramService } from '../services/instagramService';

interface Message {
    id: string;
    text: string;
    isUser: boolean;
    timestamp: Date;
}

export const ChatbotScreen: React.FC = () => {
    const navigation = useNavigation();
    const { theme, currentData } = useAppContext();
    const isDark = theme === 'dark' || theme === 'glass';
    const isGlass = theme === 'glass';
    const scrollY = useRef(new Animated.Value(0)).current;

    const bgColor = isGlass ? colors.glassBackground : (isDark ? colors.darkBackground : colors.background);
    const textColor = isGlass ? colors.glassText : (isDark ? colors.darkText : colors.text);
    const subTextColor = isGlass ? colors.darkTextSecondary : (isDark ? colors.darkTextSecondary : colors.textSecondary);

    const textStyle = { color: textColor };
    const inputBgStyle = { backgroundColor: isGlass ? 'rgba(255,255,255,0.05)' : (isDark ? '#222' : '#f0f0f0') };

    const [messages, setMessages] = useState<Message[]>([
        { id: '1', text: 'Hi! I\'m your AI Growth Assistant. Ask me anything about growing on Instagram!', isUser: false, timestamp: new Date() }
    ]);
    const [inputText, setInputText] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const flatListRef = useRef<FlatList>(null);


    useEffect(() => {
        setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
    }, [messages]);

    // Helper to pick random response
    const random = (arr: string[]) => arr[Math.floor(Math.random() * arr.length)];

    const generateResponse = (userMessage: string): string => {
        const lowerMessage = userMessage.toLowerCase();

        // Profile-specific responses
        if (currentData) {
            const profile = currentData.profile;

            if (lowerMessage.includes('follower') && !lowerMessage.includes('gain') && !lowerMessage.includes('grow') && !lowerMessage.includes('more')) {
                const responses = [
                    `@${profile.username} has ${profile.followers.toLocaleString()} followers! ${currentData.engagementRate > 3 ? 'Nice work! 👌' : 'There\'s room to grow! 💪'}`,
                    `Currently at ${profile.followers.toLocaleString()} followers. ${currentData.engagementRate > 5 ? 'That\'s great! 🌟' : 'We can help you grow more! 📈'}`,
                    `Follower count: ${profile.followers.toLocaleString()}. ${currentData.engagementRate > 4 ? 'Looking good! 😊' : 'Let\'s work on growing this! 🌱'}`
                ];
                return random(responses);
            }

            if (lowerMessage.includes('engagement')) {
                const responses = [
                    `${currentData.engagementRate}% engagement - ${currentData.averageLikes.toLocaleString()} likes, ${currentData.averageComments.toLocaleString()} comments average. ${currentData.engagementRate > 5 ? 'Fire! 🔥🔥🔥' : 'Solid, can do better! 💪'}`,
                    `Engagement game: ${currentData.engagementRate}%! That's ${currentData.averageLikes.toLocaleString()} likes per post. ${currentData.engagementRate > 4 ? 'You\'re cooking! 👨‍🍳' : 'Room for improvement! 📊'}`,
                ];
                return random(responses);
            }

            if (lowerMessage.includes('post') && lowerMessage.includes('best')) {
                const bestPost = currentData.recentPosts.reduce((prev, current) =>
                    (prev.likes + prev.comments) > (current.likes + current.comments) ? prev : current
                );
                const responses = [
                    `The GOAT post: ${bestPost.likes.toLocaleString()} likes + ${bestPost.comments.toLocaleString()} comments = VIRAL! 🔥✨`,
                    `MVP Alert! 🏆 ${bestPost.likes.toLocaleString()} likes and ${bestPost.comments.toLocaleString()} comments! Study this one!`,
                    `Best banger: ${bestPost.likes.toLocaleString()} likes! ${bestPost.comments.toLocaleString()} comments! Now THAT'S engagement! 💥`
                ];
                return random(responses);
            }

            if (lowerMessage.includes('when') && (lowerMessage.includes('post') || lowerMessage.includes('time'))) {
                const bestTime = InstagramService.findBestPostingTimes(currentData.recentPosts);
                if (bestTime.data.length > 0) {
                    const topIndex = bestTime.data.indexOf(Math.max(...bestTime.data));
                    const responses = [
                        `Your prime time: ${bestTime.labels[topIndex]}! ⏰ Mark your calendar!`,
                        `Post at ${bestTime.labels[topIndex]} for max reach! 📱 Algorithm loves this time!`,
                        `Golden hour detected: ${bestTime.labels[topIndex]}! Set that alarm! ⏰✨`
                    ];
                    return random(responses);
                }
            }

            if (lowerMessage.includes('bio')) {
                if (profile.bio) {
                    const responses = [
                        `Bio: "${profile.bio}" ${profile.bio.length > 50 ? '📖 Nice length!' : '💡 Add more juice!'}`,
                        `"${profile.bio}" - ${profile.bio.length > 60 ? 'Detailed! Love it!' : 'Could use a CTA! 🎯'}`,
                    ];
                    return random(responses);
                }
                const responses = [
                    "No bio? That's like a book with no cover! 😅 Add one!",
                    "Empty bio alert! 🚨 Fill that space with gold! ✍️",
                ];
                return random(responses);
            }

            if (lowerMessage.includes('summary') || lowerMessage.includes('overview')) {
                return `@${profile.username}: ${profile.followers.toLocaleString()} followers, ${currentData.recentPosts.length} posts, ${currentData.engagementRate}% engagement. ${currentData.engagementRate > 5 ? 'Killing it! 🔥🔥🔥' : 'On the rise! 📈'}`;
            }
        }

        // GROWTH STRATEGIES - WITH VARIATIONS
        if (lowerMessage.includes('gain') || lowerMessage.includes('grow') || lowerMessage.includes('increase') || lowerMessage.includes('more follower')) {
            const responses = [
                `💰 FOLLOWER FORMULA (Actually Works):\n\n1. POST DAILY - Consistency = King 👑\n2. REELS REELS REELS - 4x the reach!\n3. ENGAGE IN 1HR - Speed matters ⚡\n4. COLLAB OFTEN - Network = Net worth\n5. POST AT PEAK - Timing is everything\n6. RIDE TRENDS - If it's viral, hop on! 🏄\n7. ASK FOR IT - CTA = "Follow me!"\n8. FIND YOUR LANE - Niche down to blow up\n9. CROSS-POST - TikTok → IG = free promo\n10. GIVEAWAYS - Everyone loves free! 🎁`,
                `🚀 THE GROWTH GAME:\n\n✅ Daily posts (no excuses!)\n✅ Reels > everything (seriously)\n✅ Reply to ALL comments (build community)\n✅ Collab with similar accounts\n✅ Post when they're awake (not 3am lol)\n✅ Jump on trends FAST (24hrs max)\n✅ "Follow for more!" (just say it)\n✅ Be specific (jack of all trades = master of none)\n✅ Share everywhere (more eyes = more follows)\n✅ Host giveaways (growth hack!)`
            ];
            return random(responses);
        }

        // HASHTAGS - VARIATIONS
        if (lowerMessage.includes('hashtag')) {
            const responses = [
                `#️⃣ HASHTAG PLAYBOOK:\n\n📊 Use 5-10 (sweet spot!)\n\nTHE MIX:\n• 2-3 HUGE (1M+) - #art #photography\n• 3-4 MID (100K-1M) - #portraitvibes\n• 2-3 SMALL (10K-100K) - #portraitmood\n\n✅ PRO MOVES:\n• Stalk competitor tags 🕵️\n• Make YOUR branded tag\n• Track what works 📊\n\n❌ NEVER USE:\n#follow4follow #like4like #spam\n\n💡 TIP: Make 5 sets for variety!`,
                `🏷️ HASHTAG SECRETS:\n\nRule: 5-10 hashtags per post\n\nSTRATEGY:\n• BIG tags (1M+): Dream big!\n• MEDIUM (100K-1M): Your sweet spot\n• NICHE (10K-100K): Easy wins\n\n✅ DO:\n• Spy on competitors\n• Use niche tags\n• Test & optimize\n\n❌ DON'T:\n#followback #instafollow #like4like\n\nThey're BANNED! Don't risk it! 🚫`
            ];
            return random(responses);
        }

        // MORE QUESTIONS WITH VARIATIONS
        if (lowerMessage.includes('story') || lowerMessage.includes('stories')) {
            const responses = [
                `📱 STORY DOMINATION:\n\n1. POST 5-10/DAY - Be everywhere!\n2. STICKERS = GOLD - Polls, quizzes, questions\n3. SHOW REAL LIFE - People love authenticity\n4. REPOST FANS - Make 'em feel special ⭐\n5. COUNTDOWNS - Build that hype!\n6. SWIPE UP - Drive traffic (10K+ needed)\n7. ORGANIZE HIGHLIGHTS - Your best work\n8. REPLY TO EVERYTHING - Engagement!\n\n⏰ Post: 9am (coffee) 12pm (lunch) 7pm (chill)`,
                `🎯 STORY HACKS:\n\n• 5-10 per day minimum\n• Use ALL stickers (polls = research!)\n• Behind-the-scenes = authentic\n• Tag other accounts\n• Build FOMO with countdowns\n• Link to drive clicks\n• Save to highlights\n• Respond to EVERY reply\n\nStories = your 24/7 billboard! 📢`
            ];
            return random(responses);
        }

        if (lowerMessage.includes('reel')) {
            const responses = [
                `🎬 VIRAL REEL BLUEPRINT:\n\n⚡ 0-3sec: HOOK (stop the scroll!)\n📖 4-10sec: VALUE (teach/entertain)\n🎯 11-15sec: CTA ("Follow!")\n\n✅ MUST-HAVES:\n• Trending audio (24-48hrs fresh)\n• BIG captions (readability!)\n• Quick cuts (2-3sec max)\n• 9:16 vertical format\n• Killer thumbnail\n• Post 9am or 7pm\n\n❌ AVOID:\n• TikTok watermarks (instant L)\n• Bad quality\n• Long boring intros`,
                `🚀 REEL FORMULA:\n\nFirst 3 seconds = EVERYTHING\n→ Hook 'em or lose 'em\n\nThen:\n→ Deliver value FAST\n→ End with "Follow!"\n\n💡 TIPS:\n• Use trending sounds (check Reels tab)\n• Add text overlays\n• Fast pace (attention span = 3sec)\n• 9:16 only\n• Eye-catch thumbnail\n• Prime time: 9am/7pm\n\nDon't: watermarks, potato quality, slow starts`
            ];
            return random(responses);
        }

        if (lowerMessage.includes('algorithm')) {
            const responses = [
                `🤖 BEAT THE ALGORITHM:\n\n🏆 WHAT IG LOVES:\n1. SAVES (most valuable!)\n2. SHARES (tag a friend!)\n3. COMMENTS (conversations!)\n4. WATCH TIME (keep 'em watching)\n5. SPEED (engage w/in 30min)\n\n💡 HACK IT:\n• Make saveable content (tutorials)\n• "Tag a friend" CTAs\n• Reply to comments FAST\n• Use all features (Reels/Stories/Posts)\n• Consistency > everything`,
                `🧠 ALGORITHM DECODED:\n\nRANKING SIGNALS:\n• Saves > Shares > Comments > Likes\n• Watch time matters\n• Early engagement (30min)\n• Who you interact with\n• Fresh content\n\nWINNING STRATEGY:\n→ Create save-worthy content\n→ Encourage shares\n→ Reply within 1 hour\n→ Post 1-2x daily\n→ Use ALL features\n\nThink: "Would I save this?" 🤔`
            ];
            return random(responses);
        }

        if (lowerMessage.includes('shadowban')) {
            const responses = [
                `🕵️ SHADOWBAN 101:\n\n⚠️ SIGNS:\n• Reach tanked\n• Hashtags = dead\n• Invisible in feeds\n\n🛡️ PREVENTION:\n• NO spam tags!\n• NO bots/automation\n• NO spam DMing\n• Original content only\n• Don't mass follow/unfollow\n\n✅ FIX:\n• Take 2-day break 🏖️\n• Delete posts with banned tags\n• Report to IG\n• Read the rules\n\nCheck Futuristic dashboard for scan!`,
                `🚨 SHADOWBAN SURVIVAL:\n\nYOU'RE SHADOWBANNED IF:\n→ Reach dropped like crazy\n→ Hashtags not working\n→ Posts not showing up\n\nAVOID IT:\n→ Don't use #like4like #followback\n→ No bot services\n→ Don't spam\n→ Post original stuff\n→ Stay within action limits\n\nFIX IT:\n→ 48hr Instagram detox\n→ Clean up old posts\n→ Report the issue\n→ Follow community guidelines`
            ];
            return random(responses);
        }

        // IMPROVE/TIPS - CONTEXTUAL
        if (lowerMessage.includes('improve') || lowerMessage.includes('better') || lowerMessage.includes('tips')) {
            if (currentData) {
                const tips = [];
                if (currentData.engagementRate < 3) tips.push('• Ads polls & questions (instant engagement!)');
                if (currentData.recentPosts.length < 10) tips.push('• Post DAILY (consistency = growth)');
                if (!currentData.profile.bio || currentData.profile.bio.length < 20) tips.push('• Beef up that bio! Add CTA + link');
                tips.push('• Use trending audio in ALL reels');
                tips.push('• Reply within 1hr (algorithm reward!)');
                tips.push('• Post at peak times (when they\'re awake!)');

                return `🎯 CUSTOM TIPS FOR @${currentData.profile.username}:\n\n${tips.join('\n')}\n\nImplement these and watch the magic! ✨`;
            }
            const responses = [
                "💡 UNIVERSAL LAWS:\n\n• Show up daily (no days off!)\n• Quality matters (but post anyway lol)\n• Engage BEFORE posting (warm algorithm)\n• Track metrics (data > guessing)\n• Test new formats (stagnation = death)",
                "🔥 GOLDEN RULES:\n\n• Consistency beats perfection\n• Engagement = growth fuel\n• Content quality > quantity (but both is best)\n• Analyze what works\n• Try new things weekly"
            ];
            return random(responses);
        }

        // APP FEATURES & NAVIGATION
        if (lowerMessage.includes('feature') || lowerMessage.includes('what can') || lowerMessage.includes('what does this app')) {
            return `📱 INSTAGRAM ANALYZER FEATURES:\n\n✨ MAIN SCREENS:\n• Dashboard - Overview & quick actions\n• Analytics - Detailed stats & charts\n• Insights - Growth trends\n• History - Track progress over time\n• Activity - Follower insights\n\n🚀 SPECIAL DASHBOARDS:\n• Professional - Demographics, retention, best times\n• Competitive - Fake followers, content pillars\n• Futuristic - AI tools, shadowban checker\n\n💾 EXTRAS:\n• Save profiles for quick access\n• Compare multiple accounts\n• AI chatbot (that's me! 😊)\n\nWhat would you like to explore?`;
        }

        if (lowerMessage.includes('professional') && lowerMessage.includes('dashboard')) {
            return `📊 PROFESSIONAL DASHBOARD:\n\nTap "Pro Dash" from the main screen!\n\nYou'll find:\n• Audience Retention Heatmaps\n• Demographics (age, gender, location)\n• Best Time to Post\n• Story vs Feed reach\n• Audience Stickiness\n\nPerfect for serious growth tracking! 📈`;
        }

        if (lowerMessage.includes('futuristic') || (lowerMessage.includes('ai') && lowerMessage.includes('tool'))) {
            return `🚀 FUTURISTIC TOOLS:\n\nTap "Futuristic" from quick actions!\n\nFeatures:\n• AI Caption Generator\n• Profile Health Score\n• Shadowban Checker\n• Competitor Alerts\n\nAll the cutting-edge stuff! ✨`;
        }

        if (lowerMessage.includes('history') || lowerMessage.includes('track') || lowerMessage.includes('progress')) {
            return `📈 HISTORY TAB:\n\nGo to the History tab to:\n• See follower growth over time\n• Track engagement changes\n• View past searches\n• Monitor your progress\n\nSuper useful for tracking what's working! 📊`;
        }

        if (lowerMessage.includes('save') && (lowerMessage.includes('profile') || lowerMessage.includes('account'))) {
            return `⭐ SAVE PROFILES:\n\nHow to save:\n1. Search any profile\n2. Tap the star icon next to their name\n\nAccess saved profiles:\n• Tap "Saved" in quick actions\n• Or check the Dashboard screen\n\nPerfect for tracking competitors! 🕵️`;
        }

        if (lowerMessage.includes('compare') || lowerMessage.includes('comparison')) {
            return `⚖️ COMPARE PROFILES:\n\nTap "Compare" from quick actions!\n\nYou can:\n• Compare 2 accounts side-by-side\n• See who has better engagement\n• Analyze competitor strategies\n\nGreat for benchmarking! 📊`;
        }

        // MORE PROFILE-SPECIFIC QUESTIONS
        if (currentData) {
            if (lowerMessage.includes('posts') || lowerMessage.includes('how many post')) {
                return `@${currentData.profile.username} has ${currentData.recentPosts.length} recent posts loaded! ${currentData.recentPosts.length > 20 ? 'Very active! 🔥' : 'Could post more consistently! 📅'}\n\nTap "View All" to see the full grid and scroll for more!`;
            }

            if (lowerMessage.includes('following')) {
                return `@${currentData.profile.username} follows ${currentData.profile.following?.toLocaleString() || 'N/A'} accounts. ${currentData.profile.followers > (currentData.profile.following || 0) * 2 ? 'Great follower-to-following ratio! 👍' : 'Might want to clean up who they follow! 🧹'}`;
            }

            if (lowerMessage.includes('profile') && lowerMessage.includes('pic')) {
                return `@${currentData.profile.username} has a profile picture set! ${currentData.profile.profileImage ? '✅ Looking good!' : '❌ Missing - should add one!'}`;
            }

            if (lowerMessage.includes('verified') || lowerMessage.includes('blue check')) {
                return `Verification status isn't available through the public API, but @${currentData.profile.username} can apply through Instagram's settings! Keep building credibility! ✨`;
            }
        }

        // OFF-TOPIC - FRIENDLY & VARIED
        if (lowerMessage.includes('hello') || lowerMessage.includes('hi ') || lowerMessage === 'hi' || lowerMessage === 'hey') {
            const responses = [
                "Hi! 👋 How can I help you with Instagram today?",
                "Hello! 😊 I'm here to help! What would you like to know?",
                "Hey there! 🌟 Ready to learn about Instagram growth?",
                "Hi friend! 👋 Ask me anything about Instagram!"
            ];
            return random(responses);
        }

        if (lowerMessage.includes('joke') || lowerMessage.includes('funny')) {
            const jokes = [
                "Why did the influencer go to therapy? Too many fake followers! 😂\n\nBut seriously, want tips for getting real followers?",
                "What's an influencer's favorite exercise? Running their engagement up! 🏃‍♂️😄\n\nWant some engagement tips?",
                "How do influencers stay cool? They have lots of FANS! 😊\n\nSpeaking of fans, want to grow yours?",
            ];
            return random(jokes);
        }

        if (lowerMessage.includes('love') || lowerMessage.includes('date') || lowerMessage.includes('marry')) {
            const responses = [
                "Aww, that's sweet! 💕 I'm here to help you succeed on Instagram though! What questions do you have?",
                "You're kind! 😊 Let's focus on growing your Instagram together! What would you like to know?",
                "Haha, thanks! ❤️ How about we focus on Instagram for now? What can I help with?",
            ];
            return random(responses);
        }

        if (lowerMessage.includes('weather') || lowerMessage.includes('temperature') || lowerMessage.includes('rain')) {
            const responses = [
                "I'm not great with weather, but I know Instagram! ☀️ What would you like to know?",
                "It's always a good day to grow on Instagram! 🌞 How can I help?",
                "I focus on Instagram rather than weather! 😊 What questions do you have?",
            ];
            return random(responses);
        }

        if (lowerMessage.includes('food') || lowerMessage.includes('hungry') || lowerMessage.includes('eat') || lowerMessage.includes('pizza')) {
            const responses = [
                "Haha, I can't help with food, but I can help with Instagram! 🍕 What would you like to know?",
                "Hungry for followers maybe? 😊 I can help with that! What questions do you have?",
                "While you grab a snack, want to learn about Instagram growth? 🌮 Ask away!",
            ];
            return random(responses);
        }

        if (lowerMessage.includes('sleep') || lowerMessage.includes('tired') || lowerMessage.includes('bed')) {
            const responses = [
                "Rest is important! 😴 Before you go, any quick Instagram questions?",
                "Hope you get good rest! 💤 Want to ask anything about Instagram first?",
                "Tired? Take a break after we chat! 😊 What can I help you with?",
            ];
            return random(responses);
        }

        if (lowerMessage.includes('movie') || lowerMessage.includes('music') || lowerMessage.includes('song')) {
            const responses = [
                "Speaking of music... ever tried TRENDING AUDIO in reels? 🎵 Game changer!",
                "Lights, camera, ACTION! 🎬 Want to make viral reels?",
                "The only soundtrack you need: Trending Audio + Instagram Success! 🎶 Want the tutorial?",
            ];
            return random(responses);
        }

        if (lowerMessage.includes('who are you') || lowerMessage.includes('what are you')) {
            const responses = [
                "I'm your friendly Instagram assistant! 😊 I'm here to help you grow and succeed!",
                "Think of me as your Instagram helper friend! 🤖💕 Here to answer all your questions!",
                "I'm an AI assistant focused on Instagram growth! 📊 Happy to help you anytime!",
            ];
            return random(responses);
        }

        if (lowerMessage.includes('thank') || lowerMessage.includes('thanks')) {
            const responses = [
                "You're welcome! 😊 Happy to help! Feel free to ask more anytime!",
                "Glad I could help! 🌟 Let me know if you have other questions!",
                "No problem at all! 💙 I'm here whenever you need help!",
            ];
            return random(responses);
        }

        if (lowerMessage.includes('help') || lowerMessage.includes('stuck')) {
            return "I'm here for you! 😊 I can help with:\n• Growing followers\n• Best hashtags\n• Making reels\n• Boosting engagement\n• Posting strategy\n• Algorithm tips\n\nWhat would you like to know?";
        }

        // RANDOM WISDOM
        if (lowerMessage.includes('advice') || lowerMessage.includes('wisdom')) {
            const wisdom = [
                "💎 Drop this wisdom: Consistency beats perfection. Post daily, analyze weekly, optimize monthly. That's the formula!",
                "🧠 Real talk: 1 viral reel > 100 regular posts. Focus on quality hooks!",
                "✨ Pro tip: Your competitors' followers = your potential audience. Study them!",
            ];
            return random(wisdom);
        }

        // Catch-all for truly random topics
        if (!lowerMessage.includes('instagram') && !lowerMessage.includes('follow') && !lowerMessage.includes('post') &&
            !lowerMessage.includes('reel') && !lowerMessage.includes('story') && !lowerMessage.includes('hashtag') &&
            !lowerMessage.includes('grow') && !lowerMessage.includes('viral') && lowerMessage.length > 12) {
            const responses = [
                "Interesting topic! 🤔 But I'm laser-focused on IG growth. Try: 'How to gain followers' or 'Best hashtags?'",
                "Cool question, but I'm all about that Instagram life! 📸 Ask me about reels, hashtags, or growth!",
                "That's out of my league! 😅 Stick to Instagram questions and I'll make you a star! ⭐",
            ];
            return random(responses);
        }

        // Default fallback
        const defaults = currentData
            ? [
                `Let's make @${currentData.profile.username} go VIRAL! 🚀\n\nAsk:\n✅ How to gain followers\n✅ Best hashtags\n✅ Viral reel tips\n✅ Engagement hacks\n✅ Algorithm secrets\n\nFire away!`,
                `I'm here for @${currentData.profile.username}! 💪\n\nQuestions I crush:\n• Follower growth\n• Hashtag strategy\n• Reel formulas\n• Best posting times\n• Shadowban fixes\n\nWhat's up?`,
            ]
            : [
                "Ready to dominate Instagram? 📈\n\nAsk me:\n• Growth hacks?\n• Hashtag secrets?\n• Viral reel formula?\n• Best posting times?\n• Algorithm tips?\n\nLet's GO! 🔥",
                "Instagram wizard at your service! ✨\n\nI know about:\n• Gaining followers\n• Perfect hashtags\n• Viral reels\n• Engagement boosts\n• Algorithm hacks\n\nWhat do you need?",
            ];

        return random(defaults);
    };

    const handleSend = () => {
        if (!inputText.trim()) return;

        const userMessage: Message = {
            id: Date.now().toString(),
            text: inputText,
            isUser: true,
            timestamp: new Date(),
        };

        setMessages(prev => [...prev, userMessage]);
        setInputText('');
        setIsTyping(true);

        // Simulate AI thinking time (randomized for realism)
        const thinkTime = 600 + Math.random() * 400; // 600-1000ms
        setTimeout(() => {
            const response = generateResponse(inputText);
            const botMessage: Message = {
                id: (Date.now() + 1).toString(),
                text: response,
                isUser: false,
                timestamp: new Date(),
            };
            setMessages(prev => [...prev, botMessage]);
            setIsTyping(false);
        }, thinkTime);
    };

    const renderMessage = ({ item }: { item: Message }) => {
        const bubbleBg = item.isUser ? colors.primary : (isGlass ? 'rgba(255,255,255,0.1)' : (isDark ? '#2a2a2a' : '#e9e9eb'));

        return (
            <View style={[
                styles.messageBubble,
                item.isUser ? styles.userBubble : styles.botBubble,
                { backgroundColor: bubbleBg },
                isGlass && !item.isUser && { borderColor: 'rgba(255,255,255,0.1)', borderWidth: 1 }
            ]}>
                <Text style={[
                    styles.messageText,
                    { color: item.isUser ? 'white' : textStyle.color }
                ]}>
                    {item.text}
                </Text>
            </View>
        );
    };

    const insets = useSafeAreaInsets();

    return (
        <View key={theme} style={[styles.container, { backgroundColor: bgColor }]}>
            {isGlass ? (
                <DoodleBackground />
            ) : (
                <LinearGradient
                    colors={isDark ? ['#1a1a1a', '#0a0a0a'] as const : ['#f5f7fa', '#c3cfe2'] as const}
                    style={StyleSheet.absoluteFill}
                />
            )}

            {/* Header */}
            <Header
                title="AI Growth Assistant"
                subtitle={currentData ? `Assisting @${currentData.profile.username}` : "Ask me anything!"}
                showBackButton={true}
                onBackPress={() => navigation.goBack()}
                scrollY={scrollY}
            />

            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={{ flex: 1 }}
                keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
            >
                {/* Messages */}
                <Animated.FlatList
                    ref={flatListRef}
                    data={messages}
                    renderItem={renderMessage}
                    keyExtractor={(item) => item.id}
                    contentContainerStyle={styles.messagesList}
                    style={{ flex: 1 }}
                    onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
                    onScroll={Animated.event(
                        [{ nativeEvent: { contentOffset: { y: scrollY } } }],
                        { useNativeDriver: true }
                    )}
                    scrollEventThrottle={16}
                />

                {/* Typing Indicator */}
                {isTyping && (
                    <View style={[styles.typingContainer, { backgroundColor: isDark ? '#2a2a2a' : '#e9e9eb' }]}>
                        <ActivityIndicator size="small" color={colors.primary} />
                        <Text style={[styles.typingText, textStyle]}>AI is typing...</Text>
                    </View>
                )}

                {/* Input */}
                <View style={[
                    styles.inputContainer,
                    {
                        borderTopColor: isGlass ? 'rgba(255,255,255,0.1)' : (isDark ? '#333' : '#eee'),
                        backgroundColor: isGlass ? 'transparent' : bgColor,
                        paddingBottom: Math.max(insets.bottom, 12)
                    }
                ]}>
                    <TextInput
                        style={[styles.input, inputBgStyle, textStyle, isGlass && { borderColor: colors.glassBorder, borderWidth: 1 }]}
                        value={inputText}
                        onChangeText={setInputText}
                        placeholder="Ask me anything..."
                        placeholderTextColor={isDark ? '#666' : '#999'}
                        multiline
                        maxLength={500}
                    />
                    <TouchableOpacity
                        style={[styles.sendButton, { opacity: inputText.trim() ? 1 : 0.5 }]}
                        onPress={handleSend}
                        disabled={!inputText.trim()}
                    >
                        <Ionicons name="send" size={20} color="white" />
                    </TouchableOpacity>
                </View>
            </KeyboardAvoidingView>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        height: 56,
        borderBottomWidth: 1,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: 'bold',
    },
    messagesList: {
        padding: 16,
        paddingBottom: 8,
    },
    messageBubble: {
        maxWidth: '80%',
        padding: 12,
        borderRadius: 16,
        marginBottom: 8,
    },
    userBubble: {
        alignSelf: 'flex-end',
        borderBottomRightRadius: 4,
    },
    botBubble: {
        alignSelf: 'flex-start',
        borderBottomLeftRadius: 4,
    },
    messageText: {
        fontSize: 15,
        lineHeight: 20,
    },
    typingContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        padding: 12,
        borderRadius: 16,
        marginLeft: 16,
        marginBottom: 8,
        gap: 8,
    },
    typingText: {
        fontSize: 14,
        fontStyle: 'italic',
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        padding: 12,
        borderTopWidth: 1,
        gap: 8,
    },
    input: {
        flex: 1,
        maxHeight: 100,
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 20,
        fontSize: 15,
    },
    sendButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
    },
});
