import React, { createContext, useContext, useState, ReactNode } from 'react';
import { AnalyticsData, UserShort } from '../types';
import { config } from '../config';

interface AppContextType {
    currentData: AnalyticsData | null;
    setCurrentData: (data: AnalyticsData | null) => void;
    currentUsername: string;
    setCurrentUsername: (username: string) => void;
    isLoggedIn: boolean;
    setIsLoggedIn: (loggedIn: boolean) => void;
    sessionCookies: string;
    setSessionCookies: (cookies: string) => void;
    theme: 'light' | 'dark' | 'glass';
    toggleTheme: () => void;
    setTheme: (theme: 'light' | 'dark' | 'glass') => void;
    savedProfiles: UserShort[];
    toggleSaveProfile: (user: UserShort) => void;
    clearAllData: () => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

import AsyncStorage from '@react-native-async-storage/async-storage';

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [currentData, setCurrentData] = useState<AnalyticsData | null>(null);
    const [currentUsername, setCurrentUsername] = useState('');
    const [isLoggedIn, setIsLoggedInState] = useState(false);
    const [sessionCookies, setSessionCookiesState] = useState('');
    const [theme, setThemeState] = useState<'light' | 'dark' | 'glass'>('glass');
    const [savedProfiles, setSavedProfiles] = useState<UserShort[]>([]);

    const [isLoadingStorage, setIsLoadingStorage] = useState(true);

    // Load persisted data on startup
    React.useEffect(() => {
        const loadStorage = async () => {
            try {
                const [storedTheme, storedCookies, storedLogin, storedProfiles] = await Promise.all([
                    AsyncStorage.getItem('app_theme'),
                    AsyncStorage.getItem('session_cookies'),
                    AsyncStorage.getItem('is_logged_in'),
                    AsyncStorage.getItem('saved_profiles'),
                ]);

                if (storedTheme) {
                    setThemeState(storedTheme as 'light' | 'dark' | 'glass');
                }

                // Use stored user cookie if they manually logged in, else fall back to config cookie (silent background access)
                if (storedCookies) {
                    setSessionCookiesState(storedCookies);
                } else {
                    // Config cookie is used silently for API calls — does NOT log the user in
                    setSessionCookiesState(config.INSTAGRAM_SESSION_COOKIE || '');
                }

                // isLoggedIn only reflects whether the USER has manually logged in — never auto-set from config
                setIsLoggedInState(storedLogin === 'true');

                if (storedProfiles) setSavedProfiles(JSON.parse(storedProfiles));
            } catch (e) {
                console.error('Failed to load storage', e);
            } finally {
                setIsLoadingStorage(false);
            }
        };
        loadStorage();
    }, []);

    const toggleTheme = () => {
        const themes: ('light' | 'dark' | 'glass')[] = ['light', 'dark', 'glass'];
        const nextIndex = (themes.indexOf(theme as any) + 1) % themes.length;
        const newTheme = themes[nextIndex];
        setThemeState(newTheme);
        AsyncStorage.setItem('app_theme', newTheme).catch(console.error);
    };

    const setTheme = (newTheme: 'light' | 'dark' | 'glass') => {
        setThemeState(newTheme);
        AsyncStorage.setItem('app_theme', newTheme).catch(console.error);
    };

    const toggleSaveProfile = (user: UserShort) => {
        const exists = savedProfiles.find(u => u.username === user.username);
        let newProfiles: UserShort[];
        if (exists) {
            newProfiles = savedProfiles.filter(u => u.username !== user.username);
        } else {
            newProfiles = [...savedProfiles, user];
        }
        setSavedProfiles(newProfiles);
        AsyncStorage.setItem('saved_profiles', JSON.stringify(newProfiles)).catch(console.error);
    };

    const setSessionCookies = (cookies: string) => {
        setSessionCookiesState(cookies);
        if (cookies) {
            AsyncStorage.setItem('session_cookies', cookies).catch(console.error);
            setIsLoggedInState(true);
            AsyncStorage.setItem('is_logged_in', 'true').catch(console.error);
        } else {
            AsyncStorage.removeItem('session_cookies').catch(console.error);
            setIsLoggedInState(false);
            AsyncStorage.removeItem('is_logged_in').catch(console.error);
        }
    };

    const setIsLoggedIn = (loggedIn: boolean) => {
        setIsLoggedInState(loggedIn);
        AsyncStorage.setItem('is_logged_in', String(loggedIn)).catch(console.error);
        if (!loggedIn) {
            setSessionCookiesState('');
            AsyncStorage.removeItem('session_cookies').catch(console.error);
        }
    };

    const clearAllData = async () => {
        try {
            await AsyncStorage.clear();
            setCurrentData(null);
            setCurrentUsername('');
            setIsLoggedInState(false);
            setSessionCookiesState('');
            setSavedProfiles([]);
            // Keep theme or reset it? User probably wants to keep theme, but "clear cache" implies everything.
            // Let's reset theme to default (glass) as per user expectation of "fresh state".
            setThemeState('glass');
        } catch (e) {
            console.error('Failed to clear all data', e);
        }
    };

    return (
        <AppContext.Provider
            value={{
                currentData,
                setCurrentData,
                currentUsername,
                setCurrentUsername,
                isLoggedIn,
                setIsLoggedIn,
                sessionCookies,
                setSessionCookies,
                theme,
                toggleTheme,
                setTheme,
                savedProfiles,
                toggleSaveProfile,
                clearAllData
            }}
        >
            {children}
        </AppContext.Provider>
    );
};

export const useAppContext = () => {
    const context = useContext(AppContext);
    if (!context) {
        throw new Error('useAppContext must be used within AppProvider');
    }
    return context;
};
