import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, Alert, Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { colors } from '../theme/colors';
import { useAppContext } from '../context/AppContext';
import { GlassCard } from '../components/GlassCard';
import { DoodleBackground } from '../components/DoodleBackground';

export const FeedbackScreen: React.FC = () => {
    const navigation = useNavigation();
    const { theme } = useAppContext();
    const isDark = theme === 'dark' || theme === 'glass';
    const isGlass = theme === 'glass';

    const [feedbackType, setFeedbackType] = useState<'bug' | 'feature' | 'general'>('general');
    const [subject, setSubject] = useState('');
    const [message, setMessage] = useState('');
    const [email, setEmail] = useState('');
    const [rating, setRating] = useState(0);


    const textStyle = { color: isGlass ? colors.glassText : (isDark ? '#fff' : '#000') };
    const subTextStyle = { color: isGlass ? colors.darkTextSecondary : (isDark ? '#aaa' : '#666') };
    const inputBgStyle = { backgroundColor: isGlass ? 'rgba(255,255,255,0.05)' : (isDark ? '#222' : '#f0f0f0') };
    const cardStyle = { backgroundColor: isGlass ? 'rgba(255,255,255,0.05)' : (isDark ? '#1a1a1a' : '#fff') };

    const handleSubmit = () => {
        if (!subject.trim() || !message.trim()) {
            Alert.alert('Missing Information', 'Please fill in all required fields.');
            return;
        }

        const mailtoUrl = `mailto:pradiip_parmar@gmail.com?subject=Feedback: ${feedbackType.toUpperCase()} - ${subject}&body=${message}%0D%0A%0D%0A--%0D%0ARating: ${rating}/5%0D%0AUser Email: ${email}`;

        Linking.canOpenURL(mailtoUrl).then(supported => {
            if (supported) {
                Linking.openURL(mailtoUrl);
            } else {
                Alert.alert('Error', 'Could not open email client.');
            }
        });
    };

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: isGlass ? colors.glassBackground : (isDark ? '#000' : '#f5f5f5') }]} edges={['top']}>
            {!isGlass ? (
                <LinearGradient
                    colors={isDark ? ['#1a1a1a', '#000'] as const : ['#f5f5f5', '#fff'] as const}
                    style={StyleSheet.absoluteFill}
                />
            ) : (
                <DoodleBackground />
            )}

            {/* Header */}
            <View style={[styles.header, { borderBottomColor: isGlass ? 'rgba(255,255,255,0.1)' : (isDark ? '#333' : '#eee'), backgroundColor: 'transparent' }]}>
                <TouchableOpacity onPress={() => navigation.goBack()}>
                    <Ionicons name="arrow-back" size={24} color={textStyle.color} />
                </TouchableOpacity>
                <Text style={[styles.headerTitle, textStyle]}>Send Feedback</Text>
                <View style={{ width: 24 }} />
            </View>

            <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
                {/* Feedback Type */}
                <View style={styles.section}>
                    <Text style={[styles.sectionTitle, textStyle]}>Feedback Type</Text>
                    <View style={styles.typeContainer}>
                        {[
                            { type: 'bug', icon: 'bug', label: 'Bug Report', color: '#ff4444' },
                            { type: 'feature', icon: 'chatbubble', label: 'Feature Request', color: '#44ff44' },
                            { type: 'general', icon: 'chatbubble', label: 'General', color: '#4444ff' }
                        ].map((item) => (
                            <GlassCard
                                key={item.type}
                                style={[
                                    styles.typeButton,
                                    feedbackType === item.type && { borderColor: item.color, borderWidth: 2 }
                                ] as any}
                            >
                                <TouchableOpacity
                                    style={{ alignItems: 'center' }}
                                    onPress={() => setFeedbackType(item.type as any)}
                                >
                                    <Ionicons
                                        name={item.icon as any}
                                        size={28}
                                        color={feedbackType === item.type ? item.color : subTextStyle.color}
                                    />
                                    <Text style={[
                                        styles.typeLabel,
                                        feedbackType === item.type ? { color: item.color } : subTextStyle
                                    ]}>
                                        {item.label}
                                    </Text>
                                </TouchableOpacity>
                            </GlassCard>
                        ))}
                    </View>
                </View>

                {/* Rating */}
                <View style={styles.section}>
                    <Text style={[styles.sectionTitle, textStyle]}>Rate Your Experience</Text>
                    <View style={styles.ratingContainer}>
                        {[1, 2, 3, 4, 5].map((star) => (
                            <TouchableOpacity key={star} onPress={() => setRating(star)}>
                                <Ionicons
                                    name={star <= rating ? 'star' : 'star-outline'}
                                    size={40}
                                    color={star <= rating ? '#FFD700' : subTextStyle.color}
                                />
                            </TouchableOpacity>
                        ))}
                    </View>
                </View>

                {/* Subject */}
                <View style={styles.section}>
                    <Text style={[styles.sectionTitle, textStyle]}>Subject *</Text>
                    <TextInput
                        style={[styles.input, inputBgStyle, textStyle]}
                        value={subject}
                        onChangeText={setSubject}
                        placeholder="Brief summary of your feedback"
                        placeholderTextColor={subTextStyle.color}
                    />
                </View>

                {/* Message */}
                <View style={styles.section}>
                    <Text style={[styles.sectionTitle, textStyle]}>Message *</Text>
                    <TextInput
                        style={[styles.textarea, inputBgStyle, textStyle]}
                        value={message}
                        onChangeText={setMessage}
                        placeholder="Tell us more... (What happened? What did you expect? Any suggestions?)"
                        placeholderTextColor={subTextStyle.color}
                        multiline
                        numberOfLines={6}
                        textAlignVertical="top"
                    />
                </View>

                {/* Email (Optional) */}
                <View style={styles.section}>
                    <Text style={[styles.sectionTitle, textStyle]}>Email (Optional)</Text>
                    <TextInput
                        style={[styles.input, inputBgStyle, textStyle]}
                        value={email}
                        onChangeText={setEmail}
                        placeholder="your@email.com"
                        placeholderTextColor={subTextStyle.color}
                        keyboardType="email-address"
                        autoCapitalize="none"
                    />
                    <Text style={[styles.hint, subTextStyle]}>
                        We'll only use this to follow up on your feedback
                    </Text>
                </View>

                {/* Submit Button */}
                <TouchableOpacity
                    style={[styles.submitButton, { opacity: !subject.trim() || !message.trim() ? 0.5 : 1 }]}
                    onPress={handleSubmit}
                    disabled={!subject.trim() || !message.trim()}
                >
                    <LinearGradient
                        colors={colors.purplePinkGradient}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={styles.submitGradient}
                    >
                        <Ionicons name="send" size={20} color="#fff" />
                        <Text style={styles.submitText}>Submit Feedback</Text>
                    </LinearGradient>
                </TouchableOpacity>

                <Text style={[styles.footerText, subTextStyle]}>
                    Your feedback helps us improve! 💙
                </Text>
            </ScrollView>
        </SafeAreaView>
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
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        padding: 16,
        paddingBottom: 32,
    },
    section: {
        marginBottom: 24,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '600',
        marginBottom: 12,
    },
    typeContainer: {
        flexDirection: 'row',
        gap: 12,
    },
    typeButton: {
        flex: 1,
        alignItems: 'center',
        padding: 16,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: 'transparent',
    },
    typeLabel: {
        marginTop: 8,
        fontSize: 12,
        fontWeight: '600',
        textAlign: 'center',
    },
    ratingContainer: {
        flexDirection: 'row',
        justifyContent: 'center',
        gap: 8,
    },
    input: {
        borderRadius: 12,
        padding: 16,
        fontSize: 15,
    },
    textarea: {
        borderRadius: 12,
        padding: 16,
        fontSize: 15,
        minHeight: 150,
    },
    hint: {
        fontSize: 12,
        marginTop: 8,
        fontStyle: 'italic',
    },
    submitButton: {
        borderRadius: 12,
        overflow: 'hidden',
        marginTop: 8,
    },
    submitGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        gap: 8,
    },
    submitText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
    },
    footerText: {
        textAlign: 'center',
        fontSize: 14,
        marginTop: 16,
    },
});
