
import React from 'react';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { StatusBar } from 'react-native';
import { useAppContext } from '../context/AppContext';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// Screens
import { CustomTabBar } from '../components/CustomTabBar';
import { DashboardScreen } from '../screens/DashboardScreen';
import { AnalyticsScreen } from '../screens/AnalyticsScreen';
import { InsightsScreen } from '../screens/InsightsScreen';
import { HistoryScreen } from '../screens/HistoryScreen';
import { FollowersListScreen } from '../screens/FollowersListScreen';
import { LoginScreen } from '../screens/LoginScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { PostDetailsScreen } from '../screens/PostDetailsScreen';
import { PostsGridScreen } from '../screens/PostsGridScreen';
import { StoryViewerScreen } from '../screens/StoryViewerScreen';
import { ComparisonScreen } from '../screens/ComparisonScreen';
import { ProfessionalDashboard } from '../screens/ProfessionalDashboard';
import { CompetitiveDashboard } from '../screens/CompetitiveDashboard';
import { FuturisticScreen } from '../screens/FuturisticScreen';
import { SavedProfilesScreen } from '../screens/SavedProfilesScreen';
import { ChatbotScreen } from '../screens/ChatbotScreen';
import { FeedbackScreen } from '../screens/FeedbackScreen';
import { HelpCenterScreen } from '../screens/HelpCenterScreen';
import { DownloaderScreen } from '../screens/DownloaderScreen';

export type RootTabParamList = {
    Dashboard: undefined;
    Analytics: undefined;
    Insights: undefined;
    History: undefined;
    Followers: undefined;
    Settings: undefined;
};

export type RootStackParamList = {
    MainTabs: undefined;
    Login: undefined;
    PostDetails: { post: any };
    PostsGrid: { title?: string; posts: any[] };
    StoryViewer: { stories: any[]; initialIndex: number };
    Comparison: undefined;
    Professional: undefined;
    Competitive: undefined;
    Futuristic: undefined;
    SavedProfiles: undefined;
    Chatbot: undefined;
    Feedback: undefined;
    HelpCenter: undefined;
    Downloader: undefined;
};

const Tab = createBottomTabNavigator<RootTabParamList>();
const Stack = createNativeStackNavigator<RootStackParamList>();

function MainTabs() {
    return (
        <Tab.Navigator
            tabBar={(props) => <CustomTabBar {...props} />}
            screenOptions={{
                headerShown: false,
                tabBarHideOnKeyboard: true, // Hide nicely on Android when typing
            }}
        >
            <Tab.Screen name="Dashboard" component={DashboardScreen} />
            <Tab.Screen name="Analytics" component={AnalyticsScreen} />
            <Tab.Screen name="Insights" component={InsightsScreen} />
            <Tab.Screen name="History" component={HistoryScreen} />
            <Tab.Screen name="Followers" component={FollowersListScreen} />
            <Tab.Screen name="Settings" component={SettingsScreen} />
        </Tab.Navigator>
    );
}

export const AppNavigator = () => {
    const { isLoggedIn } = useAppContext();
    const theme = DarkTheme;

    return (
        <NavigationContainer theme={theme}>
            <StatusBar barStyle="light-content" />
            <Stack.Navigator screenOptions={{ headerShown: false }}>
                <Stack.Screen name="MainTabs" component={MainTabs} />
                <Stack.Screen name="Login" component={LoginScreen} />

                <Stack.Screen name="PostDetails" component={PostDetailsScreen} />
                <Stack.Screen name="PostsGrid" component={PostsGridScreen} />
                <Stack.Screen name="StoryViewer" component={StoryViewerScreen as any} options={{ presentation: 'transparentModal', headerShown: false }} />
                <Stack.Screen name="Comparison" component={ComparisonScreen} />
                <Stack.Screen name="Professional" component={ProfessionalDashboard} />
                <Stack.Screen name="Competitive" component={CompetitiveDashboard} />
                <Stack.Screen name="Futuristic" component={FuturisticScreen} />
                <Stack.Screen name="SavedProfiles" component={SavedProfilesScreen} />
                <Stack.Screen name="Chatbot" component={ChatbotScreen} />
                <Stack.Screen name="Feedback" component={FeedbackScreen} />
                <Stack.Screen name="HelpCenter" component={HelpCenterScreen} />
                <Stack.Screen name="Downloader" component={DownloaderScreen} />
            </Stack.Navigator>
        </NavigationContainer>
    );
};
