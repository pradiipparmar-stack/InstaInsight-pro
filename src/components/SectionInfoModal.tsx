import React from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, TouchableWithoutFeedback } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { colors } from '../theme/colors';
import { borderRadius, spacing, typography } from '../theme/styles';
import { useAppContext } from '../context/AppContext';

interface SectionInfoModalProps {
    visible: boolean;
    title: string;
    description: string;
    onClose: () => void;
}

export const SectionInfoModal: React.FC<SectionInfoModalProps> = ({
    visible,
    title,
    description,
    onClose
}) => {
    const { theme } = useAppContext();
    const isDark = theme === 'dark' || theme === 'glass';
    const isGlass = theme === 'glass';

    const bgOpacity = isDark ? 'rgba(0,0,0,0.7)' : 'rgba(0,0,0,0.5)';
    const modalBg = isGlass ? 'rgba(30,30,30,0.85)' : (isDark ? colors.darkCard : colors.cardBackground);
    const textColor = isGlass ? '#fff' : (isDark ? colors.darkText : colors.text);
    const subTextColor = isGlass ? 'rgba(255,255,255,0.7)' : (isDark ? colors.darkTextSecondary : colors.textSecondary);
    const borderColor = isGlass ? 'rgba(255,255,255,0.1)' : 'transparent';

    return (
        <Modal
            transparent
            visible={visible}
            animationType="fade"
            onRequestClose={onClose}
        >
            <TouchableWithoutFeedback onPress={onClose}>
                <View style={[styles.overlay, { backgroundColor: bgOpacity }]}>
                    <TouchableWithoutFeedback>
                        <View style={[
                            styles.modalContainer,
                            {
                                backgroundColor: isGlass ? (Platform.OS === 'ios' ? 'transparent' : modalBg) : modalBg,
                                borderColor: borderColor,
                                borderWidth: isGlass ? 1 : 0
                            }
                        ]}>
                            {isGlass && Platform.OS === 'ios' && (
                                <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFill} />
                            )}

                            <View style={styles.header}>
                                <View style={[styles.iconContainer, { backgroundColor: isDark ? 'rgba(225, 48, 108, 0.15)' : 'rgba(225, 48, 108, 0.1)' }]}>
                                    <Ionicons name="information" size={24} color={colors.primary} />
                                </View>
                                <Text style={[styles.title, { color: textColor }]}>{title}</Text>
                                <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                                    <Ionicons name="close" size={20} color={subTextColor} />
                                </TouchableOpacity>
                            </View>

                            <View style={styles.divider} />

                            <Text style={[styles.description, { color: subTextColor }]}>
                                {description}
                            </Text>

                            <TouchableOpacity
                                style={[styles.gotItButton, { backgroundColor: colors.primary }]}
                                onPress={onClose}
                            >
                                <Text style={styles.gotItText}>Got it</Text>
                            </TouchableOpacity>
                        </View>
                    </TouchableWithoutFeedback>
                </View>
            </TouchableWithoutFeedback>
        </Modal>
    );
};

// Start simple import to make it work
import { Platform } from 'react-native';

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: spacing.lg,
    },
    modalContainer: {
        width: '100%',
        maxWidth: 340,
        borderRadius: borderRadius.xl,
        padding: spacing.lg,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.25,
        shadowRadius: 20,
        elevation: 10,
        overflow: 'hidden', // For BlurView
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: spacing.md,
    },
    iconContainer: {
        width: 40,
        height: 40,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: spacing.md,
    },
    title: {
        flex: 1,
        fontSize: 18,
        fontWeight: 'bold',
    },
    closeButton: {
        padding: spacing.xs,
    },
    divider: {
        height: 1,
        backgroundColor: 'rgba(150,150,150,0.1)',
        marginBottom: spacing.md,
    },
    description: {
        fontSize: 15,
        lineHeight: 22,
        marginBottom: spacing.xl,
    },
    gotItButton: {
        paddingVertical: 12,
        borderRadius: borderRadius.md,
        alignItems: 'center',
        justifyContent: 'center',
    },
    gotItText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 16,
    }
});
