import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Linking, LayoutAnimation, Platform, UIManager, Animated } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { colors } from '../theme/colors';
import { useAppContext } from '../context/AppContext';
import { globalStyles, spacing } from '../theme/styles';
import { GlassCard } from '../components/GlassCard';
import { DoodleBackground } from '../components/DoodleBackground';
import { Header } from '../components/Header';

if (Platform.OS === 'android') {
    if (UIManager.setLayoutAnimationEnabledExperimental) {
        UIManager.setLayoutAnimationEnabledExperimental(true);
    }
}

interface FAQItemProps {
    question: string;
    answer: string;
    isExpanded: boolean;
    onToggle: () => void;
    isDark: boolean;
}

const FAQItem: React.FC<FAQItemProps & { isGlass?: boolean }> = ({ question, answer, isExpanded, onToggle, isDark, isGlass }) => {
    const textColor = isGlass ? colors.glassText : (isDark ? colors.darkText : colors.text);
    const subTextColor = isGlass ? colors.darkTextSecondary : (isDark ? colors.darkTextSecondary : colors.textSecondary);
    const cardColor = isDark ? colors.darkCard : colors.cardBackground;

    return (
        <GlassCard
            style={[styles.faqItem, !isGlass && { backgroundColor: cardColor }] as any}
        >
            <TouchableOpacity
                onPress={onToggle}
                activeOpacity={0.7}
            >
                <View style={styles.faqHeader}>
                    <Text style={[styles.faqQuestion, { color: textColor }]}>{question}</Text>
                    <Ionicons
                        name={isExpanded ? "chevron-up" : "chevron-down"}
                        size={20}
                        color={subTextColor}
                    />
                </View>
                {isExpanded && (
                    <Text style={[styles.faqAnswer, { color: subTextColor }]}>
                        {answer}
                    </Text>
                )}
            </TouchableOpacity>
        </GlassCard>
    );
};

export const HelpCenterScreen: React.FC = () => {
    const navigation = useNavigation();
    const { theme } = useAppContext();
    const isDark = theme === 'dark' || theme === 'glass';
    const isGlass = theme === 'glass';
    const [expandedId, setExpandedId] = useState<string | null>(null);

    const scrollY = useRef(new Animated.Value(0)).current;

    // Entry Animations
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const slideAnim = useRef(new Animated.Value(50)).current;

    useEffect(() => {
        Animated.parallel([
            Animated.timing(fadeAnim, {
                toValue: 1,
                duration: 800,
                useNativeDriver: true,
            }),
            Animated.timing(slideAnim, {
                toValue: 0,
                duration: 800,
                useNativeDriver: true,
            }),
        ]).start();
    }, []);

    const toggleExpand = (id: string) => {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setExpandedId(expandedId === id ? null : id);
    };

    const textStyle = { color: isGlass ? colors.glassText : (isDark ? colors.darkText : colors.text) };
    const bgColor = isGlass ? colors.glassBackground : (isDark ? colors.darkBackground : colors.background);

    const faqs = [
        {
            id: '1',
            question: 'How do I analyze my profile?',
            answer: 'Currently, the dashboard shows demo data. In a future update, you will be able to connect your real Instagram account securely to fetch live insights.'
        },
        {
            id: '2',
            question: 'Is my data safe?',
            answer: 'Yes! We prioritize privacy. We do not store your password, and all data is processed locally on your device where possible.'
        },
        {
            id: '3',
            question: 'How does the "Futuristic Mode" work?',
            answer: 'Futuristic Mode is a UI concept that demonstrates advanced visualization. You can access it from the dashboard to see your metrics in a sci-fi style interface.'
        },
        {
            id: '4',
            question: 'Can I export my reports?',
            answer: 'Yes, you can export your analytics data from the Settings screen under the "Data & Privacy" section.'
        },
        {
            id: '5',
            question: 'How do I contact support?',
            answer: 'You can scroll down to the "Still need help?" section on this page or go to Settings > Contact Us to email our support team directly.'
        }
    ];

    return (
        <View style={[globalStyles.container, { backgroundColor: bgColor }]}>
            {/* Background */}
            {!isGlass ? (
                <LinearGradient
                    colors={isDark ? ['#1a1a1a', '#0a0a0a'] as const : ['#f5f7fa', '#c3cfe2'] as const}
                    style={StyleSheet.absoluteFill}
                />
            ) : (
                <DoodleBackground />
            )}

            {/* Header with Scroll Animation */}

            <Header
                title="Help Center"
                showBackButton={true}
                onBackPress={() => navigation.goBack()}
                scrollY={scrollY}
            />

            <Animated.ScrollView
                contentContainerStyle={styles.content}
                onScroll={Animated.event(
                    [{ nativeEvent: { contentOffset: { y: scrollY } } }],
                    { useNativeDriver: true }
                )}
                scrollEventThrottle={16}
            >
                <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
                    {/* Search Bar Placeholder (Visual only for now) */}
                    <View style={[styles.searchBar, { backgroundColor: isGlass ? 'rgba(255,255,255,0.05)' : (isDark ? '#222' : '#f0f0f0'), borderColor: isGlass ? colors.glassBorder : 'transparent', borderWidth: isGlass ? 1 : 0 }]}>
                        <Ionicons name="search" size={20} color={isGlass ? colors.darkTextSecondary : (isDark ? '#888' : '#666')} />
                        <Text style={[styles.searchText, { color: isGlass ? colors.darkTextSecondary : (isDark ? '#888' : '#666') }]}>
                            Search for help...
                        </Text>
                    </View>

                    {/* Popular Topics / Guides */}
                    <Text style={[styles.sectionTitle, textStyle]}>Popular Topics</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.guidesScroll}>
                        {[
                            { icon: 'analytics', label: 'Analytics' },
                            { icon: 'shield-checkmark', label: 'Privacy' },
                            { icon: 'trending-up', label: 'Growth' },
                            { icon: 'settings', label: 'Account' },
                        ].map((topic, index) => (
                            <GlassCard
                                key={index}
                                style={[styles.guideCard, !isGlass && { backgroundColor: isDark ? colors.darkCard : colors.cardBackground }] as any}
                            >
                                <TouchableOpacity
                                    style={{ alignItems: 'center' }}
                                >
                                    <View style={[styles.iconContainer, { backgroundColor: isGlass ? 'rgba(255,255,255,0.1)' : (isDark ? '#333' : '#e8e8e8') }]}>
                                        <Ionicons name={topic.icon as any} size={24} color={colors.primary} />
                                    </View>
                                    <Text style={[styles.guideLabel, textStyle]}>{topic.label}</Text>
                                </TouchableOpacity>
                            </GlassCard>
                        ))}
                    </ScrollView>

                    {/* FAQs */}
                    <Text style={[styles.sectionTitle, textStyle, { marginTop: spacing.xl }]}>
                        Frequently Asked Questions
                    </Text>
                    <View style={styles.faqList}>
                        {faqs.map((faq) => (
                            <FAQItem
                                key={faq.id}
                                question={faq.question}
                                answer={faq.answer}
                                isExpanded={expandedId === faq.id}
                                onToggle={() => toggleExpand(faq.id)}
                                isDark={isDark}
                                isGlass={isGlass}
                            />
                        ))}
                    </View>

                    {/* Contact Support */}
                    <View style={[styles.contactContainer, { backgroundColor: isGlass ? 'rgba(255,255,255,0.05)' : (isDark ? '#1a1a1a' : '#f8f9fa'), borderColor: isGlass ? 'rgba(255,255,255,0.1)' : 'transparent', borderWidth: isGlass ? 1 : 0 }]}>
                        <Text style={[styles.contactTitle, textStyle]}>Still need help?</Text>
                        <Text style={[styles.contactSubtitle, { color: isGlass ? colors.darkTextSecondary : (isDark ? '#aaa' : '#666') }]}>
                            Our support team is just a tap away.
                        </Text>
                        <TouchableOpacity
                            style={styles.contactButton}
                            onPress={() => Linking.openURL('mailto:pradiip_parmar@gmail.com')}
                        >
                            <LinearGradient
                                colors={colors.purplePinkGradient}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 0 }}
                                style={styles.contactGradient}
                            >
                                <Ionicons name="mail" size={20} color="#fff" />
                                <Text style={styles.contactButtonText}>Contact Support</Text>
                            </LinearGradient>
                        </TouchableOpacity>
                    </View>
                </Animated.View>
            </Animated.ScrollView>
        </View>
    );
};

const styles = StyleSheet.create({
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.md,
        borderBottomWidth: 1,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: 'bold',
    },
    content: {
        padding: spacing.md,
        paddingBottom: spacing.xxl,
    },
    searchBar: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: spacing.md,
        borderRadius: 12,
        marginBottom: spacing.lg,
    },
    searchText: {
        marginLeft: spacing.sm,
        fontSize: 14,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '700',
        marginBottom: spacing.md,
    },
    guidesScroll: {
        flexGrow: 0,
        marginBottom: spacing.sm,
    },
    guideCard: {
        //width: 100,
        padding: spacing.md,
        //borderRadius: 12,
        marginRight: spacing.md,
        alignItems: 'center',
        // Shadow/Elevation
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 2,
    },
    iconContainer: {
        width: 48,
        height: 48,
        borderRadius: 24,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: spacing.sm,
    },
    guideLabel: {
        fontSize: 12,
        fontWeight: '600',
    },
    faqList: {
        gap: spacing.sm,
    },
    faqItem: {
        //borderRadius: 12,
        padding: spacing.md,
        overflow: 'hidden',
    },
    faqHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    faqQuestion: {
        fontSize: 15,
        fontWeight: '600',
        flex: 1,
        marginRight: spacing.md,
    },
    faqAnswer: {
        fontSize: 14,
        lineHeight: 20,
        marginTop: spacing.md,
    },
    contactContainer: {
        marginTop: spacing.xxl,
        padding: spacing.xl,
        borderRadius: 16,
        alignItems: 'center',
    },
    contactTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 8,
    },
    contactSubtitle: {
        fontSize: 14,
        textAlign: 'center',
        marginBottom: spacing.lg,
    },
    contactButton: {
        width: '100%',
        borderRadius: 12,
        overflow: 'hidden',
    },
    contactGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 14,
        paddingHorizontal: 24,
        gap: 8,
    },
    contactButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
    },
});
