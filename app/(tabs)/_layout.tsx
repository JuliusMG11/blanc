import { Tabs } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing } from '@/constants/theme';

type TabIconProps = { name: keyof typeof Ionicons.glyphMap; focused: boolean };

const TabIcon = ({ name, focused }: TabIconProps) => (
  <View style={[styles.iconWrapper, focused && styles.iconActive]}>
    <Ionicons name={name} size={24} color={colors.onDark} />
  </View>
);

const TabLayout = () => (
  <Tabs
    screenOptions={{
      headerShown: false,
      tabBarStyle: styles.tabBar,
      tabBarShowLabel: false,
    }}
  >
    <Tabs.Screen
      name="index"
      options={{
        tabBarIcon: ({ focused }) => <TabIcon name="add-circle-outline" focused={focused} />,
        tabBarAccessibilityLabel: 'Create',
      }}
    />
    <Tabs.Screen
      name="posts"
      options={{
        tabBarIcon: ({ focused }) => <TabIcon name="images-outline" focused={focused} />,
        tabBarAccessibilityLabel: 'My Posts',
      }}
    />
    <Tabs.Screen
      name="wallet"
      options={{
        tabBarIcon: ({ focused }) => <TabIcon name="wallet-outline" focused={focused} />,
        tabBarAccessibilityLabel: 'Wallet',
      }}
    />
    <Tabs.Screen
      name="profile"
      options={{
        tabBarIcon: ({ focused }) => <TabIcon name="person-outline" focused={focused} />,
        tabBarAccessibilityLabel: 'Profile',
      }}
    />
  </Tabs>
);

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: colors.tabBar,
    borderTopWidth: 0,
    height: 72,
    paddingBottom: spacing.sm,
    paddingTop: spacing.sm,
  },
  iconWrapper: {
    width: 42,
    height: 42,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.sm,
  },
  iconActive: {
    backgroundColor: colors.tabIconActive,
  },
});

export default TabLayout;
