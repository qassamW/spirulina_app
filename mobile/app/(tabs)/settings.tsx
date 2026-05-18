import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

export default function SettingsScreen() {
  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="light" backgroundColor="#0F1724" />
      <View style={styles.container}>
        <Text style={styles.title}>Settings</Text>
        <Text style={styles.sub}>Coming soon</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#0F1724' },
  container: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 20, fontWeight: '700', color: '#E2EAF0', marginBottom: 8 },
  sub: { fontSize: 14, color: '#4A5D6E' },
});
